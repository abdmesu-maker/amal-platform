-- Standard is free forever; activation follows business approval, not payment.
UPDATE subscriptions AS s
SET status = CASE WHEN b.status = 'active' THEN 'active' ELSE 'pending' END,
    updated_at = now()
FROM businesses AS b
WHERE b.id = s.business_id
  AND s.tier = 'STANDARD';
