-- Members who have not submitted the class email form still need a roster row,
-- so the signup flow can recognise their matric number and send them to the form.
alter table public.roster alter column email drop not null;
