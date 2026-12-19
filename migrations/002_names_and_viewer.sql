alter table staff add column if not exists first_name text not null default '';
alter table staff add column if not exists last_name text not null default '';
alter table staff add column if not exists viewer_sub text not null default '';

update staff
set first_name = split_part(full_name, ' ', 1),
    last_name = case
      when position(' ' in full_name) > 0 then btrim(substr(full_name, position(' ' in full_name) + 1))
      else ''
    end
where first_name = '' and last_name = '';
