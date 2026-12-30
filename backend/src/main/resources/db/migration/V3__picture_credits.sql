-- The content is imported again at every start, so existing rows only need to be valid until then.
alter table word
  add column picture_source varchar(500) not null,
  add column picture_author varchar(200) not null,
  add column picture_licence varchar(50) not null,
  add column picture_cropped boolean not null;
