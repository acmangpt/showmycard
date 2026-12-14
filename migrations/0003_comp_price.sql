-- Optional comp (recent-sale median in S$). Null on cards saved before this column.
alter table cards add column if not exists comp_price double precision null;
