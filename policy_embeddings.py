import json
from urllib.request import Request, urlopen

def embed_clause(text):
    payload = {"model": "nomic-embed-text", "input": text}
    request = Request(
        "http://127.0.0.1:11434/api/embed",
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )

    with urlopen(request, timeout=120) as response:
        embedding = json.load(response)["embeddings"][0]

    if len(embedding) != 768:
        raise ValueError(f"Expected 768 dimensions, got {len(embedding)}")

    return json.dumps(embedding)