-- ==============================================================================
-- DEVELOPMENT SEED DATA — Aditya University Hostel Complaint Management
-- DO NOT run test roll numbers in production without replacing with real data.
-- ==============================================================================

insert into public.hostel_blocks (code, name, gender, total_floors, warden_contact_name, warden_contact_phone, warden_contact_email)
values
  ('BH-A', 'Boys Hostel Block A (Godavari)', 'boys', 4, 'Mr. S. Narasimha Murthy (Placeholder)', '+91 90000 00102', 'warden.bha@adityauniversity.edu.in'),
  ('BH-B', 'Boys Hostel Block B (Krishna)', 'boys', 4, 'Mr. P. Srinivasulu (Placeholder)', '+91 90000 00103', 'warden.bhb@adityauniversity.edu.in'),
  ('GH-A', 'Girls Hostel Block A (Padmavathi)', 'girls', 4, 'Mrs. M. Lakshmi Devi (Placeholder)', '+91 90000 00104', 'warden.gha@adityauniversity.edu.in')
on conflict (code) do nothing;

-- Seed rooms for each block
insert into public.rooms (block_id, room_number, floor, capacity)
select b.id, r.room_no, r.fl, 4
from public.hostel_blocks b
cross join (
  values
    ('101', 1), ('102', 1), ('103', 1), ('104', 1),
    ('201', 2), ('202', 2), ('203', 2), ('204', 2),
    ('301', 3), ('302', 3), ('303', 3), ('304', 3),
    ('401', 4), ('402', 4)
) as r(room_no, fl)
on conflict (block_id, room_number) do nothing;

-- Seed complaint categories
insert into public.complaint_categories (slug, name, description, default_sla_hours, route_to_admin_only, icon, sort_order)
values
  ('electrical', 'Electrical', 'Fans, lights, sockets, switches, power cuts, and wiring faults.', 48, false, 'zap', 1),
  ('plumbing', 'Plumbing', 'Water leakage, taps, flush tanks, showers, geysers, and drains.', 48, false, 'droplets', 2),
  ('food_mess', 'Food / Mess', 'Food quality, hygiene, drinking water, menu issues, and dining hall.', 48, false, 'utensils', 3),
  ('cleanliness', 'Cleanliness', 'Room, corridor, washroom housekeeping, garbage disposal, and pest control.', 48, false, 'sparkles', 4),
  ('wifi', 'Wi-Fi / Network', 'Internet outages, slow speed, dead zones, and router issues.', 48, false, 'wifi', 5),
  ('furniture', 'Furniture', 'Beds, mattresses, study tables, chairs, wardrobes, doors, and locks.', 48, false, 'armchair', 6),
  ('security', 'Security', 'CCTV, perimeter lighting, unauthorized entry, and gate concerns.', 4, false, 'shield', 7),
  ('ragging_safety', 'Ragging & Safety', 'Ragging, harassment, bullying, or immediate safety threat — goes straight to Admin.', 4, true, 'shield-alert', 8),
  ('other', 'Other', 'General hostel issues not listed in other categories.', 48, false, 'help-circle', 9)
on conflict (slug) do nothing;

-- Seed pre-approved student roll numbers (development / demo)
insert into public.approved_roll_numbers (roll_number, full_name, department, year_of_study, assigned_block_id)
select v.roll, v.fname, v.dept, v.yr, hb.id
from (
  values
    ('24A91A0501', 'Aarav Reddy', 'CSE', 2, 'BH-A'),
    ('24A91A0502', 'Sai Kiran Kumar', 'CSE', 2, 'BH-A'),
    ('24A91A0503', 'Ananya Sharma', 'IT', 2, 'GH-A'),
    ('24A91A0504', 'Harsha Vardhan', 'ECE', 3, 'BH-B'),
    ('24A91A0505', 'Divya Sri', 'AI & ML', 1, 'GH-A'),
    ('24A91A0506', 'Karthikeya Rao', 'EEE', 2, 'BH-A'),
    ('24A91A0507', 'Sneha Latha', 'CSE', 3, 'GH-A'),
    ('24A91A0508', 'Vamsi Krishna', 'MECH', 2, 'BH-B'),
    ('24A91A0509', 'Meghana Chowdary', 'ECE', 1, 'GH-A'),
    ('24A91A0510', 'Rohan Varma', 'CSE', 4, 'BH-B')
) as v(roll, fname, dept, yr, bcode)
join public.hostel_blocks hb on hb.code = v.bcode
on conflict (roll_number) do nothing;
