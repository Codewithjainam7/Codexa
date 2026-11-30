import pickle
import yaml


def load_data(payload: bytes):
    obj = pickle.loads(payload)
    cfg = yaml.load(payload, Loader=yaml.Loader)
    return obj, cfg
