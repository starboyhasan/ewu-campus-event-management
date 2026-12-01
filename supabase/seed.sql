-- =====================================================================
-- EWU Campus Event Management System — realistic seed data
-- Run as the database owner (postgres) AFTER all migrations:
--   supabase db reset            (local, runs automatically)
--   or paste into the SQL editor / execute via MCP for the hosted project
-- Idempotent: it refuses to run twice (checks for departments).
-- All seeded accounts are real Supabase Auth users (email confirmed).
--   Demo password  : Demo@12345   (admin@ewu.demo, organizer@ewu.demo, student@ewu.demo)
--   Other accounts : Ewu@2026!    (everyone else)
-- Times are Asia/Dhaka (UTC+6). Fall 2026 semester = Sep–Dec 2026.
-- =====================================================================

do $seed$
begin
  if exists (select 1 from public.departments) then
    raise notice 'Seed already applied — skipping.';
    return;
  end if;

  -- -------------------------------------------------------------- departments
  insert into public.departments (dept_code, dept_name) values
    ('CSE',   'Computer Science and Engineering'),
    ('EEE',   'Electrical and Electronic Engineering'),
    ('BBA',   'Business Administration'),
    ('ENG',   'English'),
    ('PHRM',  'Pharmacy'),
    ('ECO',   'Economics'),
    ('CE',    'Civil Engineering'),
    ('GEB',   'Genetic Engineering and Biotechnology');

  -- -------------------------------------------------------------- categories
  insert into public.event_categories (category_name) values
    ('Seminar'), ('Workshop'), ('Competition'), ('Cultural'), ('Sports'), ('Career Fair');

  -- -------------------------------------------------------------- venues
  insert into public.venues (venue_name, building, room_no, capacity) values
    ('Main Auditorium',          'Main Campus', 'AUD-01', 600),
    ('Multipurpose Hall',        'Main Campus', 'MPH-B1', 400),
    ('Seminar Room 1',           'Main Campus', '220',    120),
    ('Seminar Room 2',           'Main Campus', '221',    100),
    ('Computer Lab 630',         'Main Campus', '630',     45),
    ('Robotics Lab 532',         'Main Campus', '532',     35),
    ('Open Air Stage',           'Main Campus', 'OAS',    800),
    ('Central Library Hall',     'Main Campus', 'LIB-3',   80),
    ('Indoor Games Room',        'Main Campus', 'B-105',   60),
    ('Conference Room 1015',     'Main Campus', '1015',    50);

  -- -------------------------------------------------------------- clubs
  insert into public.clubs (club_name, description, advisor_name, founded_on) values
    ('EWU Computer Programming Club', 'Competitive programming, hackathons and software workshops.', 'Dr. Mohammad Rezwanul Huq', '2004-03-12'),
    ('EWU Robotics Club',             'Robotics, embedded systems and the EWU Mars Rover team.',       'Dr. Anisur Rahman',           '2011-08-01'),
    ('EWU Cultural Club',             'Music, dance, drama and the annual cultural fest.',             'Ms. Farhana Haque',           '2000-01-20'),
    ('EWU Debating Club',             'Parliamentary and Asian-format debating, MUN.',                 'Mr. Tanvir Ahmed',            '2002-06-05'),
    ('EWU Business Club',             'Case competitions, entrepreneurship talks and career prep.',    'Dr. Shamsun Nahar',           '2003-09-14'),
    ('EWU Photography Club',          'Photo walks, exhibitions and editing workshops.',               'Mr. Kazi Mahmud',             '2009-02-28'),
    ('EWU Sports Club',               'Football, cricket, table tennis and chess tournaments.',        'Mr. Rafiqul Islam',           '2001-04-10'),
    ('EWU Pharmacy Society',          'Health awareness, pharma industry visits and seminars.',        'Dr. Sufia Islam',             '2008-11-03'),
    ('EWU Economics Forum',           'Policy talks, budget analysis and the econ olympiad.',          'Dr. A. K. Enamul Haque',      '2010-07-22');

  -- -------------------------------------------------------------- accounts
  create temp table seed_people (
    idx int, email text, full_name text, role text, dept text, student_id text, phone text, pwd text
  ) on commit drop;

  insert into seed_people values
    -- admins
    ( 1, 'admin@ewu.demo',              'Dr. Nusrat Jahan',        'Admin',     'CSE',  null,            '+8801711000001', 'Demo@12345'),
    ( 2, 'registrar.admin@ewu.demo',    'Md. Kamrul Hasan',        'Admin',     'BBA',  null,            '+8801711000002', 'Ewu@2026!'),
    -- organizers (faculty coordinators / club officers)
    ( 3, 'organizer@ewu.demo',          'Tahsin Rahman',           'Organizer', 'CSE',  null,            '+8801811000003', 'Demo@12345'),
    ( 4, 'robotics.lead@ewu.demo',      'Sadia Afrin',             'Organizer', 'EEE',  null,            '+8801811000004', 'Ewu@2026!'),
    ( 5, 'cultural.sec@ewu.demo',       'Arif Hossain',            'Organizer', 'ENG',  null,            '+8801811000005', 'Ewu@2026!'),
    ( 6, 'business.coord@ewu.demo',     'Dr. Farzana Akter',       'Organizer', 'BBA',  null,            '+8801811000006', 'Ewu@2026!'),
    ( 7, 'sports.coord@ewu.demo',       'Mahmudul Karim',          'Organizer', 'ECO',  null,            '+8801811000007', 'Ewu@2026!'),
    -- students
    ( 8, 'student@ewu.demo',            'Ayesha Siddiqua',         'Student',   'CSE',  '2023-1-60-045', '+8801911000008', 'Demo@12345'),
    ( 9, 'rafi.ahmed@ewu.demo',         'Rafi Ahmed',              'Student',   'CSE',  '2022-3-60-112', '+8801911000009', 'Ewu@2026!'),
    (10, 'nabila.islam@ewu.demo',       'Nabila Islam',            'Student',   'CSE',  '2023-2-60-078', '+8801911000010', 'Ewu@2026!'),
    (11, 'tanvir.hasan@ewu.demo',       'Tanvir Hasan',            'Student',   'EEE',  '2022-1-80-034', '+8801911000011', 'Ewu@2026!'),
    (12, 'maliha.chowdhury@ewu.demo',   'Maliha Chowdhury',        'Student',   'BBA',  '2023-1-10-201', '+8801911000012', 'Ewu@2026!'),
    (13, 'sakib.rahman@ewu.demo',       'Sakib Al Rahman',         'Student',   'CSE',  '2021-3-60-019', '+8801911000013', 'Ewu@2026!'),
    (14, 'farhan.kabir@ewu.demo',       'Farhan Kabir',            'Student',   'EEE',  '2023-3-80-056', '+8801911000014', 'Ewu@2026!'),
    (15, 'tasnim.ara@ewu.demo',         'Tasnim Ara',              'Student',   'ENG',  '2022-2-30-087', '+8801911000015', 'Ewu@2026!'),
    (16, 'imran.hossain@ewu.demo',      'Imran Hossain',           'Student',   'ECO',  '2023-1-40-023', '+8801911000016', 'Ewu@2026!'),
    (17, 'sumaiya.akter@ewu.demo',      'Sumaiya Akter',           'Student',   'PHRM', '2022-1-70-041', '+8801911000017', 'Ewu@2026!'),
    (18, 'zubair.alam@ewu.demo',        'Zubair Alam',             'Student',   'BBA',  '2021-2-10-155', '+8801911000018', 'Ewu@2026!'),
    (19, 'raisa.tabassum@ewu.demo',     'Raisa Tabassum',          'Student',   'CSE',  '2024-1-60-009', '+8801911000019', 'Ewu@2026!'),
    (20, 'mehedi.hasan@ewu.demo',       'Mehedi Hasan',            'Student',   'CE',   '2022-3-90-067', '+8801911000020', 'Ewu@2026!'),
    (21, 'anika.tahsin@ewu.demo',       'Anika Tahsin',            'Student',   'GEB',  '2023-2-77-012', '+8801911000021', 'Ewu@2026!'),
    (22, 'shafiq.uddin@ewu.demo',       'Shafiq Uddin',            'Student',   'EEE',  '2021-1-80-098', '+8801911000022', 'Ewu@2026!'),
    (23, 'lamia.noor@ewu.demo',         'Lamia Noor',              'Student',   'ENG',  '2024-2-30-031', '+8801911000023', 'Ewu@2026!'),
    (24, 'nafis.iqbal@ewu.demo',        'Nafis Iqbal',             'Student',   'CSE',  '2022-2-60-140', '+8801911000024', 'Ewu@2026!'),
    (25, 'priya.das@ewu.demo',          'Priya Das',               'Student',   'PHRM', '2023-3-70-018', '+8801911000025', 'Ewu@2026!'),
    (26, 'rakib.hassan@ewu.demo',       'Rakib Hassan',            'Student',   'ECO',  '2022-1-40-073', '+8801911000026', 'Ewu@2026!'),
    (27, 'jannatul.ferdous@ewu.demo',   'Jannatul Ferdous',        'Student',   'BBA',  '2024-1-10-044', '+8801911000027', 'Ewu@2026!'),
    (28, 'asif.mahmud@ewu.demo',        'Asif Mahmud',             'Student',   'CSE',  '2021-3-60-201', '+8801911000028', 'Ewu@2026!'),
    (29, 'tamanna.rahman@ewu.demo',     'Tamanna Rahman',          'Student',   'CE',   '2023-1-90-026', '+8801911000029', 'Ewu@2026!'),
    (30, 'omar.faruk@ewu.demo',         'Omar Faruk',              'Student',   'EEE',  '2024-2-80-015', '+8801911000030', 'Ewu@2026!'),
    (31, 'sharmin.sultana@ewu.demo',    'Sharmin Sultana',         'Student',   'GEB',  '2022-2-77-050', '+8801911000031', 'Ewu@2026!'),
    (32, 'tahmid.khan@ewu.demo',        'Tahmid Khan',             'Student',   'CSE',  '2023-3-60-162', '+8801911000032', 'Ewu@2026!'),
    (33, 'nusaiba.karim@ewu.demo',      'Nusaiba Karim',           'Student',   'BBA',  '2022-3-10-090', '+8801911000033', 'Ewu@2026!'),
    (34, 'riyad.hossen@ewu.demo',       'Riyad Hossen',            'Student',   'ECO',  '2024-1-40-007', '+8801911000034', 'Ewu@2026!'),
    (35, 'faria.haque@ewu.demo',        'Faria Haque',             'Student',   'ENG',  '2023-2-30-064', '+8801911000035', 'Ewu@2026!');

  perform private.create_auth_user(p.email, p.pwd, jsonb_build_object('full_name', p.full_name))
  from seed_people p order by p.idx;

  update public.users u
     set role_id    = (select r.role_id from public.roles r where r.role_name = p.role),
         dept_id    = (select d.dept_id from public.departments d where d.dept_code = p.dept),
         student_id = p.student_id,
         phone      = p.phone,
         full_name  = p.full_name,
         created_at = timestamptz '2026-08-20 10:00+06' + (p.idx || ' hours')::interval
    from seed_people p
   where u.email = p.email;

  -- -------------------------------------------------------------- club members
  insert into public.club_members (club_id, user_id, position, joined_on)
  select c.club_id, u.user_id, m.position, m.joined::date
  from (values
    ('EWU Computer Programming Club', 'organizer@ewu.demo',         'President',         '2024-01-15'),
    ('EWU Computer Programming Club', 'student@ewu.demo',           'Executive',         '2024-02-01'),
    ('EWU Computer Programming Club', 'rafi.ahmed@ewu.demo',        'Vice President',    '2023-06-11'),
    ('EWU Computer Programming Club', 'nabila.islam@ewu.demo',      'Member',            '2024-03-05'),
    ('EWU Computer Programming Club', 'sakib.rahman@ewu.demo',      'General Secretary', '2022-09-18'),
    ('EWU Computer Programming Club', 'raisa.tabassum@ewu.demo',    'Member',            '2025-01-10'),
    ('EWU Computer Programming Club', 'nafis.iqbal@ewu.demo',       'Treasurer',         '2023-02-20'),
    ('EWU Computer Programming Club', 'tahmid.khan@ewu.demo',       'Member',            '2024-10-02'),
    ('EWU Robotics Club',             'robotics.lead@ewu.demo',     'President',         '2023-05-04'),
    ('EWU Robotics Club',             'tanvir.hasan@ewu.demo',      'Vice President',    '2023-01-12'),
    ('EWU Robotics Club',             'farhan.kabir@ewu.demo',      'Member',            '2024-02-22'),
    ('EWU Robotics Club',             'shafiq.uddin@ewu.demo',      'Executive',         '2022-08-30'),
    ('EWU Robotics Club',             'omar.faruk@ewu.demo',        'Member',            '2025-01-08'),
    ('EWU Robotics Club',             'asif.mahmud@ewu.demo',       'Member',            '2023-07-19'),
    ('EWU Cultural Club',             'cultural.sec@ewu.demo',      'General Secretary', '2023-03-03'),
    ('EWU Cultural Club',             'tasnim.ara@ewu.demo',        'Executive',         '2023-04-14'),
    ('EWU Cultural Club',             'lamia.noor@ewu.demo',        'Member',            '2025-02-01'),
    ('EWU Cultural Club',             'priya.das@ewu.demo',         'Member',            '2024-01-27'),
    ('EWU Cultural Club',             'faria.haque@ewu.demo',       'Member',            '2024-06-06'),
    ('EWU Cultural Club',             'student@ewu.demo',           'Member',            '2024-03-15'),
    ('EWU Debating Club',             'faria.haque@ewu.demo',       'President',         '2024-02-11'),
    ('EWU Debating Club',             'imran.hossain@ewu.demo',     'Member',            '2024-01-09'),
    ('EWU Debating Club',             'lamia.noor@ewu.demo',        'Member',            '2025-03-01'),
    ('EWU Business Club',             'business.coord@ewu.demo',    'Executive',         '2022-01-01'),
    ('EWU Business Club',             'maliha.chowdhury@ewu.demo',  'President',         '2023-02-15'),
    ('EWU Business Club',             'zubair.alam@ewu.demo',       'Vice President',    '2022-05-05'),
    ('EWU Business Club',             'jannatul.ferdous@ewu.demo',  'Member',            '2024-09-12'),
    ('EWU Business Club',             'nusaiba.karim@ewu.demo',     'Treasurer',         '2023-01-30'),
    ('EWU Photography Club',          'anika.tahsin@ewu.demo',      'President',         '2023-08-08'),
    ('EWU Photography Club',          'mehedi.hasan@ewu.demo',      'Member',            '2024-04-04'),
    ('EWU Sports Club',               'sports.coord@ewu.demo',      'Executive',         '2021-01-01'),
    ('EWU Sports Club',               'rakib.hassan@ewu.demo',      'President',         '2022-03-03'),
    ('EWU Sports Club',               'riyad.hossen@ewu.demo',      'Member',            '2024-09-20'),
    ('EWU Sports Club',               'tamanna.rahman@ewu.demo',    'Member',            '2023-10-10'),
    ('EWU Pharmacy Society',          'sumaiya.akter@ewu.demo',     'President',         '2023-01-01'),
    ('EWU Pharmacy Society',          'priya.das@ewu.demo',         'Member',            '2024-02-02'),
    ('EWU Economics Forum',           'imran.hossain@ewu.demo',     'Vice President',    '2024-03-03'),
    ('EWU Economics Forum',           'rakib.hassan@ewu.demo',      'Member',            '2023-09-09')
  ) as m(club, email, position, joined)
  join public.clubs c on c.club_name = m.club
  join public.users u on u.email = m.email;

  -- -------------------------------------------------------------- events
  -- code: E01..E30 (used below to attach registrations / feedback)
  create temp table seed_events (
    code text, title text, description text, category text, club text, venue text,
    organizer text, starts timestamptz, hours numeric, deadline_days int,
    max_p int, status text, reason text
  ) on commit drop;

  insert into seed_events values
  -- ===== Completed (Fall 2026, already happened) =====
  ('E01','Intra-EWU Programming Contest Fall 2026','Three-hour ICPC-style team contest for all EWU students.','Competition','EWU Computer Programming Club','Computer Lab 630','organizer@ewu.demo','2026-09-12 10:00+06',4,2,45,'Completed',null),
  ('E02','Git & GitHub Hands-on Workshop','Version control fundamentals, branching and pull requests.','Workshop','EWU Computer Programming Club','Computer Lab 630','organizer@ewu.demo','2026-09-26 14:00+06',3,1,40,'Completed',null),
  ('E03','Career in Software Engineering — Alumni Talk','EWU alumni from Google, bKash and Brain Station 23 share their journeys.','Seminar','EWU Computer Programming Club','Seminar Room 1','organizer@ewu.demo','2026-10-10 11:00+06',2,1,120,'Completed',null),
  ('E04','Line Follower Robot Workshop','Build and tune a PID-controlled line follower in teams of three.','Workshop','EWU Robotics Club','Robotics Lab 532','robotics.lead@ewu.demo','2026-09-19 10:00+06',5,2,35,'Completed',null),
  ('E05','RoboWar Qualifier 2026','Qualifier round for the national RoboWar championship.','Competition','EWU Robotics Club','Multipurpose Hall','robotics.lead@ewu.demo','2026-10-24 09:00+06',6,3,200,'Completed',null),
  ('E06','Autumn Cultural Night','Music, dance and drama by EWU Cultural Club members.','Cultural','EWU Cultural Club','Main Auditorium','cultural.sec@ewu.demo','2026-10-03 17:00+06',4,2,500,'Completed',null),
  ('E07','Rabindra-Nazrul Sandhya','An evening of Rabindra Sangeet and Nazrul Geeti.','Cultural','EWU Cultural Club','Open Air Stage','cultural.sec@ewu.demo','2026-11-07 17:30+06',3,2,600,'Completed',null),
  ('E08','Business Case Championship — Round 1','Teams solve a live FMCG case in 3 hours and pitch to judges.','Competition','EWU Business Club','Seminar Room 2','business.coord@ewu.demo','2026-09-30 10:00+06',5,3,100,'Completed',null),
  ('E09','Personal Branding on LinkedIn','Workshop on CVs, LinkedIn profiles and networking.','Workshop','EWU Business Club','Conference Room 1015','business.coord@ewu.demo','2026-10-17 15:00+06',2,1,50,'Completed',null),
  ('E10','Inter-Department Football Tournament','Knock-out football tournament between departments.','Sports','EWU Sports Club','Open Air Stage','sports.coord@ewu.demo','2026-10-15 08:00+06',8,4,300,'Completed',null),
  ('E11','Chess Championship Fall 2026','Swiss-format rapid chess championship.','Sports','EWU Sports Club','Indoor Games Room','sports.coord@ewu.demo','2026-11-14 10:00+06',6,2,60,'Completed',null),
  ('E12','Antibiotic Resistance Awareness Seminar','Pharmacy Society seminar with guest speakers from icddr,b.','Seminar','EWU Pharmacy Society','Seminar Room 1','business.coord@ewu.demo','2026-11-02 11:00+06',2,1,120,'Completed',null),
  ('E13','Campus Job Fair — Fall 2026','30+ employers recruiting interns and fresh graduates.','Career Fair','EWU Business Club','Multipurpose Hall','business.coord@ewu.demo','2026-11-21 10:00+06',6,2,400,'Completed',null),
  ('E14','Data Structures Bootcamp','Intensive weekend session on trees, graphs and DP.','Workshop','EWU Computer Programming Club','Computer Lab 630','organizer@ewu.demo','2026-11-18 10:00+06',4,2,45,'Completed',null),
  -- ===== Approved upcoming =====
  ('E15','EWU Hackathon 2026: Smart Dhaka','24-hour hackathon on smart-city problems for Dhaka.','Competition','EWU Computer Programming Club','Multipurpose Hall','organizer@ewu.demo','2026-12-12 09:00+06',24,5,200,'Approved',null),
  ('E16','Intro to Machine Learning with Python','Hands-on: NumPy, pandas, scikit-learn on real datasets.','Workshop','EWU Computer Programming Club','Computer Lab 630','organizer@ewu.demo','2026-12-05 14:00+06',3,2,45,'Approved',null),
  ('E17','Research Paper Writing Seminar','How to write and publish your first IEEE conference paper.','Seminar',null,'Seminar Room 1','organizer@ewu.demo','2026-12-08 11:00+06',2,1,120,'Approved',null),
  ('E18','Arduino for Beginners','Sensors, actuators and your first embedded project.','Workshop','EWU Robotics Club','Robotics Lab 532','robotics.lead@ewu.demo','2026-12-06 10:00+06',4,2,35,'Approved',null),
  ('E19','Victory Day Cultural Programme','Celebrating 16 December with songs, poetry and drama.','Cultural','EWU Cultural Club','Main Auditorium','cultural.sec@ewu.demo','2026-12-16 16:00+06',4,2,550,'Approved',null),
  ('E20','Winter Badminton Tournament','Singles and doubles badminton for students and faculty.','Sports','EWU Sports Club','Indoor Games Room','sports.coord@ewu.demo','2026-12-19 09:00+06',8,3,60,'Approved',null),
  ('E21','Spring Career Fair 2027','Meet recruiters from banks, telecoms and tech firms.','Career Fair','EWU Business Club','Multipurpose Hall','business.coord@ewu.demo','2027-01-23 10:00+06',6,3,400,'Approved',null),
  ('E22','Startup Pitch Night','Student startups pitch to angel investors.','Competition','EWU Business Club','Seminar Room 2','business.coord@ewu.demo','2026-12-10 17:00+06',3,2,100,'Approved',null),
  ('E23','Competitive Programming Mentorship (Small Group)','Small-group mentorship with ICPC regionalists — 5 seats only.','Workshop','EWU Computer Programming Club','Conference Room 1015','organizer@ewu.demo','2026-12-14 15:00+06',2,1,5,'Approved',null),
  ('E24','Budget 2026-27 Policy Dialogue','Economics Forum discussion on the national budget.','Seminar','EWU Economics Forum','Central Library Hall','sports.coord@ewu.demo','2026-12-03 15:00+06',2,0,80,'Approved',null),
  -- ===== Pending (awaiting admin approval) =====
  ('E25','Cloud Computing with AWS Workshop','Deploy a full-stack app on AWS free tier.','Workshop','EWU Computer Programming Club','Computer Lab 630','organizer@ewu.demo','2026-12-20 10:00+06',4,2,45,'Pending',null),
  ('E26','Drone Building Workshop','Assemble and fly a quadcopter. Clashes with Badminton slot? No — different venue.','Workshop','EWU Robotics Club','Robotics Lab 532','robotics.lead@ewu.demo','2026-12-22 10:00+06',5,2,30,'Pending',null),
  ('E27','Spring Musical Auditions','Auditions for the spring musical production.','Cultural','EWU Cultural Club','Main Auditorium','cultural.sec@ewu.demo','2026-12-16 17:00+06',2,1,100,'Pending',null),
  ('E28','Photography Walk: Old Dhaka','Guided photo walk around Ahsan Manzil and Shankhari Bazar.','Cultural','EWU Photography Club','Open Air Stage','cultural.sec@ewu.demo','2027-01-09 07:00+06',5,3,40,'Pending',null),
  -- ===== Rejected / Cancelled =====
  ('E29','All-Night Gaming Marathon','Overnight LAN gaming session.','Sports','EWU Sports Club','Computer Lab 630','sports.coord@ewu.demo','2026-12-13 20:00+06',10,2,45,'Rejected','Overnight events in academic labs are not permitted by university policy.'),
  ('E30','Debate Workshop with Guest Adjudicators','Cancelled: guest adjudicators unavailable.','Workshop','EWU Debating Club','Seminar Room 2','cultural.sec@ewu.demo','2026-11-28 15:00+06',3,1,100,'Cancelled',null),
  ('E31','Spring Photo Exhibition 2026','Annual exhibition of student photography.','Cultural','EWU Photography Club','Central Library Hall','cultural.sec@ewu.demo','2026-03-14 11:00+06',6,2,80,'Completed',null);

  insert into public.events (title, description, category_id, club_id, venue_id, organizer_id,
                             start_time, end_time, registration_deadline, max_participants,
                             status, rejection_reason, created_at)
  select s.title, s.description,
         (select c.category_id from public.event_categories c where c.category_name = s.category),
         (select cl.club_id from public.clubs cl where cl.club_name = s.club),
         (select v.venue_id from public.venues v where v.venue_name = s.venue),
         (select u.user_id from public.users u where u.email = s.organizer),
         s.starts,
         s.starts + (s.hours || ' hours')::interval,
         s.starts - (s.deadline_days || ' days')::interval - interval '2 hours',
         s.max_p, s.status, s.reason,
         s.starts - interval '21 days'
  from seed_events s
  order by s.code;

  -- -------------------------------------------------------------- registrations
  -- Students are numbered 8..35 (seed_people.idx); events by code number.
  create temp table seed_map as
  select s.code, substr(s.code, 2)::int as en, e.event_id, s.status, s.max_p
  from seed_events s join public.events e on e.title = s.title;

  -- Completed events: ~55% of students registered, ~80% of those attended.
  insert into public.registrations (event_id, user_id, registered_at, attendance_status)
  select m.event_id, u.user_id,
         e.registration_deadline - ((p.idx % 5) + 1) * interval '1 day',
         case when (p.idx * 3 + m.en * 5) % 10 < 8 then 'Attended' else 'Absent' end
  from seed_map m
  join public.events e on e.event_id = m.event_id
  cross join seed_people p
  join public.users u on u.email = p.email
  where m.status = 'Completed'
    and p.role = 'Student'
    and (   (p.idx * 7 + m.en * 13) % 20 < 11
         -- loyal core of the Programming Club: attend every club event
         or (p.email in ('student@ewu.demo', 'rafi.ahmed@ewu.demo', 'sakib.rahman@ewu.demo')
             and m.code in ('E01', 'E02', 'E03', 'E14')))
  on conflict (event_id, user_id) do nothing;

  -- loyal members always attended
  update public.registrations r set attendance_status = 'Attended'
    from seed_map m, public.users u
   where r.event_id = m.event_id and r.user_id = u.user_id
     and m.code in ('E01', 'E02', 'E03', 'E14')
     and u.email in ('student@ewu.demo', 'rafi.ahmed@ewu.demo', 'sakib.rahman@ewu.demo');

  -- Upcoming approved events: ~35% of students registered (still open).
  insert into public.registrations (event_id, user_id, registered_at, attendance_status)
  select m.event_id, u.user_id, timestamptz '2026-11-25 12:00+06' + (p.idx || ' hours')::interval,
         case when (p.idx + m.en) % 11 = 0 then 'Cancelled' else 'Registered' end
  from seed_map m
  cross join seed_people p
  join public.users u on u.email = p.email
  where m.status = 'Approved'
    and m.code not in ('E23', 'E24')
    and p.role = 'Student'
    and p.email <> 'student@ewu.demo'
    and (p.idx * 5 + m.en * 11) % 20 < 7;

  -- the demo student is registered for two upcoming events
  insert into public.registrations (event_id, user_id, registered_at, attendance_status)
  select m.event_id, u.user_id, timestamptz '2026-11-27 09:30+06', 'Registered'
  from seed_map m, public.users u
  where u.email = 'student@ewu.demo' and m.code in ('E15', 'E19')
  on conflict (event_id, user_id) do nothing;

  -- E23 (5 seats) is FULL — used to demonstrate the "event is full" rule.
  insert into public.registrations (event_id, user_id, registered_at, attendance_status)
  select m.event_id, u.user_id, timestamptz '2026-11-26 10:00+06', 'Registered'
  from seed_map m, public.users u
  where m.code = 'E23'
    and u.email in ('rafi.ahmed@ewu.demo', 'nabila.islam@ewu.demo', 'sakib.rahman@ewu.demo',
                    'nafis.iqbal@ewu.demo', 'tahmid.khan@ewu.demo');

  -- -------------------------------------------------------------- feedback
  -- About two thirds of attendees leave feedback; each event has its own
  -- "quality" so averages differ (needed for the rating reports).
  insert into public.feedback (event_id, user_id, rating, comment, submitted_at)
  select r.event_id, r.user_id,
         greatest(1, least(5,
           (case m.code when 'E01' then 5 when 'E02' then 4 when 'E03' then 5 when 'E04' then 4
                        when 'E05' then 4 when 'E06' then 5 when 'E07' then 4 when 'E08' then 3
                        when 'E09' then 3 when 'E10' then 4 when 'E11' then 3 when 'E12' then 3
                        when 'E13' then 4 when 'E14' then 4 else 3 end)
           + ((p.idx + m.en) % 3) - 1)),
         (array[
            'Very well organised, learned a lot!',
            'Great speakers and good time management.',
            'Venue was a bit crowded but the content was excellent.',
            'Would love a follow-up session.',
            'Started late, otherwise good.',
            'Excellent hands-on activities.',
            'Helpful volunteers and clear instructions.',
            null
          ])[1 + (p.idx * 3 + m.en) % 8],
         e.end_time + ((p.idx % 4) + 1) * interval '6 hours'
  from public.registrations r
  join seed_map m on m.event_id = r.event_id
  join public.events e on e.event_id = r.event_id
  join public.users u on u.user_id = r.user_id
  join seed_people p on p.email = u.email
  where r.attendance_status = 'Attended'
    and (p.idx + m.en) % 3 <> 0
    -- leave a couple of the demo student's attended events without feedback
    and not (p.email = 'student@ewu.demo' and m.code in ('E14', 'E03'));

  -- -------------------------------------------------------------- announcements
  insert into public.announcements (event_id, posted_by, title, message, posted_at)
  select (select m.event_id from seed_map m where m.code = a.code),
         (select u.user_id from public.users u where u.email = a.author),
         a.title, a.message, a.posted::timestamptz
  from (values
    (null,  'admin@ewu.demo',          'Welcome to Fall 2026 events!',            'All club events now go through the online approval system. Organizers: please submit at least one week in advance.', '2026-09-01 09:00+06'),
    (null,  'registrar.admin@ewu.demo','Victory Day holiday',                     'The university will remain closed on 16 December except for the Victory Day programme.', '2026-11-28 10:00+06'),
    ('E15', 'organizer@ewu.demo',      'Hackathon team formation',                'Teams of 3–4. Register your team members by 7 December. Problem statements will be revealed at the opening.', '2026-11-26 18:00+06'),
    ('E15', 'organizer@ewu.demo',      'Food and accommodation',                  'Dinner, midnight snacks and breakfast will be provided. Bring your own laptop and charger.', '2026-11-29 12:00+06'),
    ('E16', 'organizer@ewu.demo',      'Install Python before the workshop',      'Please install Anaconda (Python 3.12) on your laptop before arriving. Lab PCs are also available.', '2026-11-28 15:00+06'),
    ('E18', 'robotics.lead@ewu.demo',  'Kits provided',                           'Arduino Uno kits will be provided; please return them after the workshop.', '2026-11-27 11:00+06'),
    ('E19', 'cultural.sec@ewu.demo',   'Rehearsal schedule',                      'Rehearsals every Sunday and Tuesday at 4 PM in the Main Auditorium.', '2026-11-25 16:00+06'),
    ('E21', 'business.coord@ewu.demo', 'Bring printed CVs',                       'Carry at least 10 printed copies of your CV. Formal dress code applies.', '2026-11-30 09:00+06'),
    ('E22', 'business.coord@ewu.demo', 'Pitch deck submission',                   'Submit your pitch deck (max 10 slides) by 8 December.', '2026-11-24 14:00+06'),
    ('E13', 'business.coord@ewu.demo', 'Thank you for attending the Job Fair',    'Over 1,200 CVs were collected by 34 employers. Interview calls will be sent directly by companies.', '2026-11-22 10:00+06'),
    ('E20', 'sports.coord@ewu.demo',   'Fixture published',                       'Badminton fixtures are pinned on the Sports Club notice board.', '2026-11-29 17:00+06')
  ) as a(code, author, title, message, posted);
end
$seed$;
