-- Null when a word has no hint that may be shown.
alter table word
  add column hint_tamil varchar(200),
  add column hint_latin varchar(200),
  add column hint_approved boolean;
