CREATE TABLE order_items (
    id bigint PRIMARY KEY,
    product_name text NOT NULL
);

CREATE TABLE return_requests (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    order_item_id bigint NOT NULL UNIQUE REFERENCES order_items (id),
    reason text NOT NULL CHECK (char_length(trim(reason)) BETWEEN 1 AND 1000),
    status text NOT NULL DEFAULT 'pending',
    created_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO order_items (id, product_name) VALUES (1, 'Wireless headphones');
