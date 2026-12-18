import json
from urllib.request import Request, urlopen
from policy_embeddings import embed_clause

import psycopg
from psycopg.rows import dict_row

from main import DATABASE_URL


# def embed_clause(text):
#     payload = {"model": "nomic-embed-text", "input": text}
#     request = Request(
#         "http://127.0.0.1:11434/api/embed",
#         data=json.dumps(payload).encode("utf-8"),
#         headers={"Content-Type": "application/json"},
#         method="POST",
#     )

#     with urlopen(request, timeout=120) as response:
#         embedding = json.load(response)["embeddings"][0]

#     if len(embedding) != 768:
#         raise ValueError(f"Expected 768 dimensions, got {len(embedding)}")

#     return json.dumps(embedding)


with psycopg.connect(DATABASE_URL, row_factory=dict_row) as connection:
    clauses = connection.execute(
        """
        SELECT policy_effective_from, clause_key, clause_text
        FROM return_policy_clauses
        WHERE embedding IS NULL
        ORDER BY policy_effective_from, clause_key
        """
    ).fetchall()

    for clause in clauses:
        vector = embed_clause(clause["clause_text"])
        connection.execute(
            """
            UPDATE return_policy_clauses
            SET embedding = %s::vector
            WHERE policy_effective_from = %s AND clause_key = %s
            """,
            (vector, clause["policy_effective_from"], clause["clause_key"]),
        )

print(f"Saved embeddings for {len(clauses)} clause(s).")