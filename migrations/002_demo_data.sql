INSERT INTO return_policies (
    effective_from, return_window_days, policy_text
)
VALUES
    (
        DATE '2000-01-01',
        45,
        'Customers may request a return within 45 calendar days after delivery.'
    ),
    (
        CURRENT_DATE - 25,
        30,
        'Customers may request a return within 30 calendar days after delivery.'
    );

INSERT INTO return_policy_clauses (
    policy_effective_from, clause_key, clause_text
)
SELECT effective_from, 'return_window', policy_text
FROM return_policies
UNION ALL
SELECT effective_from,
       'defective_item',
       'If an item malfunctions or stops working, describe the defect when submitting your return request.'
FROM return_policies;

INSERT INTO order_items (
    id, product_name, purchased_on, delivered_on, paid_amount_cents
)
VALUES
    (1, 'USB-C charger', CURRENT_DATE - 45, CURRENT_DATE - 40, 2499),
    (2, 'Late return test item', CURRENT_DATE - 51, CURRENT_DATE - 46, 1999),
    (3, 'Missing delivery date test', CURRENT_DATE - 8, NULL, 2999),
    (4, 'Timeout test charger', CURRENT_DATE - 8, CURRENT_DATE - 5, 2499);