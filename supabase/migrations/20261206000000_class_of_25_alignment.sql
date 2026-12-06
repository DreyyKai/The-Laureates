-- Align existing rows with the Class of 2025 branding and the renamed specialty.
update public.members
set specialty = 'Community Medicine'
where specialty = 'Public Health';

update public.members
set firm = 'Bayero University Kano • Class of ''25'
where firm = 'Bayero University Kano • Class of ''26';

update public.members
set gala_token = replace(gala_token, 'LAUR-26-', 'LAUR-25-')
where gala_token like 'LAUR-26-%';
