-- Seed data for TalentBridge (Companies, Sample Jobs, Freelance Projects, Career Resources)
-- Note: User-owned rows (users, candidate_profiles, applications, etc.) require valid auth.users UUIDs
-- when inserted into a live Supabase Auth project. Replace placeholder UUIDs or sign up via the UI
-- and link your recruiter account to one of these companies.

INSERT INTO public.companies (id, name, slug, logo_url, tagline, description, industry, company_size, website, headquarters, office_locations, founded_year, is_verified, verified_at)
VALUES
  (
    '11111111-1111-1111-1111-111111111101',
    'Stripeflow Cloud',
    'stripeflow-cloud',
    '/logos/stripeflow.svg',
    'Financial infrastructure and real-time billing APIs for global teams.',
    'Stripeflow Cloud builds developer-first financial rails, automated reconciliation engines, and multi-currency treasury products serving over 40,000 high-growth SaaS businesses worldwide.',
    'FinTech & Payments',
    '501-1000',
    'https://stripeflow.example.com',
    'San Francisco, CA',
    ARRAY['San Francisco, CA', 'New York, NY', 'Dublin, Ireland', 'Bengaluru, India'],
    2019,
    TRUE,
    NOW()
  ),
  (
    '11111111-1111-1111-1111-111111111102',
    'AetherMind Labs',
    'aethermind-labs',
    '/logos/aethermind.svg',
    'Enterprise AI workflows and human-in-the-loop reasoning platforms.',
    'AetherMind Labs partners with Fortune 500 engineering teams to deploy reliable agentic automation, retrieval pipelines, and low-latency inference clusters.',
    'Artificial Intelligence',
    '201-500',
    'https://aethermind.example.com',
    'London, UK',
    ARRAY['London, UK', 'Toronto, Canada', 'Remote'],
    2021,
    TRUE,
    NOW()
  ),
  (
    '11111111-1111-1111-1111-111111111103',
    'VeloHealth Systems',
    'velohealth-systems',
    '/logos/velohealth.svg',
    'Modern clinical interoperability and patient-first care coordination.',
    'VeloHealth Systems empowers hospitals and digital clinics with HIPAA-compliant FHIR data pipelines, real-time triage tooling, and virtual consultation suites.',
    'HealthTech',
    '201-500',
    'https://velohealth.example.com',
    'Boston, MA',
    ARRAY['Boston, MA', 'Austin, TX', 'Remote'],
    2018,
    TRUE,
    NOW()
  ),
  (
    '11111111-1111-1111-1111-111111111104',
    'Northstar Logistics',
    'northstar-logistics',
    '/logos/northstar.svg',
    'Autonomous supply chain visibility and freight optimization.',
    'Northstar Logistics connects ports, carriers, and enterprise warehouses through predictive routing software and IoT telemetry analytics.',
    'Supply Chain & Logistics',
    '1001-5000',
    'https://northstar.example.com',
    'Seattle, WA',
    ARRAY['Seattle, WA', 'Chicago, IL', 'Singapore'],
    2015,
    TRUE,
    NOW()
  ),
  (
    '11111111-1111-1111-1111-111111111105',
    'PixelCraft Studio',
    'pixelcraft-studio',
    '/logos/pixelcraft.svg',
    'Collaborative design systems and creative cloud tooling.',
    'PixelCraft Studio crafts vector rendering engines, multiplayer prototyping tools, and enterprise design-token pipelines for product teams.',
    'Design & SaaS',
    '51-200',
    'https://pixelcraft.example.com',
    'Amsterdam, NL',
    ARRAY['Amsterdam, NL', 'Berlin, Germany', 'Remote'],
    2020,
    FALSE,
    NULL
  ),
  (
    '11111111-1111-1111-1111-111111111106',
    'Kinetix Cyber',
    'kinetix-cyber',
    '/logos/kinetix.svg',
    'Zero-trust cloud security and runtime threat intelligence.',
    'Kinetix Cyber protects Kubernetes workloads, API gateways, and multi-cloud IAM architectures against zero-day lateral movement.',
    'Cybersecurity',
    '201-500',
    'https://kinetix.example.com',
    'New York, NY',
    ARRAY['New York, NY', 'Tel Aviv, Israel', 'Bengaluru, India'],
    2019,
    TRUE,
    NOW()
  )
ON CONFLICT (slug) DO NOTHING;
