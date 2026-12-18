"""Tests de check-cpin-rules.py : chaque cas KO rejoue une friction réelle d'un premier déploiement.

Lancer : uv run --with pytest --with pyyaml pytest tests/dso/check-cpin-rules
"""
import copy
import subprocess
import sys
from pathlib import Path

import pytest
import yaml

HERE = Path(__file__).parent
SCRIPT = HERE.parents[2] / "skills/dso/helm-chart-cpin/scripts/check-cpin-rules.py"
QUOTA = ["--quota-cpu", "200m", "--quota-memory", "0.2Gi"]
BASE = [doc for doc in yaml.safe_load_all((HERE / "ok.yaml").read_text()) if doc]


def run(docs, *args):
    result = subprocess.run([sys.executable, str(SCRIPT), *args], input=yaml.safe_dump_all(docs),
                            capture_output=True, text=True, check=False)
    return result.returncode, result.stdout


def mutate(change):
    docs = copy.deepcopy(BASE)
    by_kind = {doc["kind"]: doc for doc in docs}
    change(by_kind)
    return [doc for doc in docs if doc.get("kind")]


def container(by_kind):
    return by_kind["Deployment"]["spec"]["template"]["spec"]["containers"][0]


def test_ok_passes_all_options():
    code, out = run(BASE, *QUOTA, "--app-port", "3000", "--require-ingress")
    assert code == 0, out


@pytest.mark.parametrize("friction,change,args,expected", [
    ("F1 image placeholder", lambda k: container(k).update(image="docker.io/debian:0.1.3"), [], "image placeholder"),
    ("latest interdit", lambda k: container(k).update(image="harbor.x/p/app:latest"), [], "sans tag versionné"),
    ("F3 quota mémoire", lambda k: container(k)["resources"]["limits"].update(memory="256Mi"), QUOTA, "limits.memory"),
    ("F3 quota cpu", lambda k: container(k)["resources"]["limits"].update(cpu="500m"), QUOTA, "limits.cpu"),
    ("F5 app sur un autre port", lambda k: None, ["--app-port", "8080"], "écoute sur 8080"),
    ("F5 probe sur un port absent", lambda k: container(k)["livenessProbe"]["httpGet"].update(port=8080), [],
     "livenessProbe vise le port 8080"),
    ("F5 backend ingress = containerPort", lambda k: k["Ingress"]["spec"]["rules"][0]["http"]["paths"][0]["backend"]
     ["service"]["port"].update(number=3000), [], "503"),
    ("F6 host d'exemple", lambda k: k["Ingress"]["spec"]["rules"][0].update(host="domain.local"), [], "404"),
    ("F6 ingress désactivé", lambda k: k["Ingress"].clear(), ["--require-ingress"], "aucun Ingress"),
    ("labels Kyverno", lambda k: k["Deployment"]["spec"]["template"]["metadata"]["labels"].pop("tier"), [],
     "label pod manquant 'tier'"),
    ("NodePort", lambda k: k["Service"]["spec"].update(type="NodePort"), [], "NodePort interdit"),
])
def test_ko_is_detected(friction, change, args, expected):
    code, out = run(mutate(change), *args)
    assert code == 1, f"{friction} non détecté :\n{out}"
    assert expected in out, out


def test_surge_over_quota_warns():
    def no_unavailable(by_kind):
        by_kind["Deployment"]["spec"]["strategy"]["rollingUpdate"]["maxUnavailable"] = 0
    code, out = run(mutate(no_unavailable), *QUOTA)
    assert code == 0, out
    assert "pendant le rolling update" in out


def pod_template_spec(kind_docs):
    return kind_docs["Deployment"]["spec"]["template"]["spec"]


def sized(name, memory, **extra):
    limits = {"cpu": "10m", "memory": memory}
    return {"name": name, "image": "docker.io/library/redis:7.4", "ports": [{"containerPort": 6379}],
            "resources": {"limits": limits, "requests": limits}, **extra}


def test_app_container_limits_port_and_image_to_the_application():
    docs = mutate(lambda d: pod_template_spec(d)["containers"].append(sized("cache", "32Mi")))
    app = pod_template_spec({doc["kind"]: doc for doc in BASE})["containers"][0]
    expected = app["image"].rsplit(":", 1)[0]
    args = ("--app-port", "3000", "--expected-image", expected)
    code, out = run(docs, *args, "--app-container", app["name"])
    assert "erreur(s)" in out and "cache: containerPort" not in out and "cache: chemin d'image" not in out
    code, out = run(docs, *args)
    assert code == 1 and "cache: containerPort" in out and "cache: chemin d'image" in out


def test_app_image_is_checked_wherever_it_runs():
    app = pod_template_spec({doc["kind"]: doc for doc in BASE})["containers"][0]
    expected = app["image"].rsplit(":", 1)[0]
    wrong = expected.replace("/mi-monprojet/", "/autre-projet/")
    assert wrong != expected
    migrate = sized("migrate", "32Mi") | {"image": f"{wrong}:1.0"}
    docs = mutate(lambda d: pod_template_spec(d).update(initContainers=[migrate]))
    code, out = run(docs, "--expected-image", expected, "--app-container", app["name"])
    assert code == 1 and "migrate: chemin d'image" in out


def test_app_container_that_does_not_exist_is_an_error():
    code, out = run(BASE, "--app-container", "absent")
    assert code == 1 and "aucun conteneur de ce nom" in out


def test_init_container_counts_in_the_quota():
    docs = mutate(lambda d: pod_template_spec(d).update(initContainers=[sized("migrate", "4Gi")]))
    code, out = run(docs, "--quota-memory", "2Gi")
    assert code == 1 and "limits.memory 4096Mi > quota" in out


def test_job_parallelism_counts_in_the_quota():
    job = {"apiVersion": "batch/v1", "kind": "Job", "metadata": {"name": "batch"},
           "spec": {"parallelism": 4, "template": {"metadata": {"labels": {"app": "a", "env": "dev", "tier": "back"}},
                                                  "spec": {"containers": [sized("batch", "128Mi")]}}}}
    code, out = run([job], "--quota-memory", "256Mi")
    assert code == 1 and "limits.memory 512Mi > quota" in out


def test_require_ingress_without_a_deployment():
    code, out = run([], "--require-ingress")
    assert code == 1 and "aucun Ingress/Route" in out


def test_empty_job_and_replica_fields_count_as_absent():
    job = {"apiVersion": "batch/v1", "kind": "Job", "metadata": {"name": "batch"},
           "spec": {"completions": None, "parallelism": None,
                    "template": {"metadata": {"labels": {"app": "a", "env": "dev", "tier": "back"}},
                                 "spec": {"containers": [sized("batch", "128Mi")]}}}}
    code, out = run([job], "--quota-memory", "256Mi")
    assert code == 0, out
    docs = mutate(lambda d: d["Deployment"]["spec"].update(replicas=None))
    code, out = run(docs, "--quota-memory", "8Gi")
    assert "erreur(s)" in out, out
