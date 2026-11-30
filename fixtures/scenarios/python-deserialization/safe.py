import json
import yaml


def load_data_safe(payload: str):
    obj = json.loads(payload)
    cfg = yaml.safe_load(payload)
    return obj, cfg
