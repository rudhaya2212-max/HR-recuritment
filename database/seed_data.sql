-- OFFERTRUST Seed Data (Reference SQL for PostgreSQL)
-- Note: The FastAPI backend also automatically seeds rich demo data on startup if the database is empty.

INSERT INTO companies (name, domain, domain_verified, trust_score, industry, headquarters, is_blacklisted)
VALUES
  ('TechNova Solutions Pvt Ltd', 'technova.io', TRUE, 94.50, 'Cloud & AI Software', 'Bengaluru, India', FALSE),
  ('FinEdge Global Services', 'finedge.com', TRUE, 89.00, 'FinTech', 'Mumbai, India', FALSE),
  ('Apex Cybernetics Corp', 'apex-cyber-jobs.xyz', FALSE, 28.00, 'Unknown / Unverified', 'Unverified', FALSE)
ON CONFLICT (domain) DO NOTHING;

INSERT INTO campus_drives (university_name, drive_title, company_name, one_student_one_offer, total_offers, verified_offers, status)
VALUES
  ('National Institute of Technology', 'Fall 2026 SDE Campus Drive', 'TechNova Solutions Pvt Ltd', TRUE, 42, 39, 'Active'),
  ('IIT Bombay Placement Cell', 'FinTech Quant Analyst Drive', 'FinEdge Global Services', TRUE, 18, 17, 'Active');
