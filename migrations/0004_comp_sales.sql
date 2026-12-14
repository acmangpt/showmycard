-- Completed sales behind the comp. Null when the card has no saved list.
alter table cards add column if not exists comp_sales jsonb null;
