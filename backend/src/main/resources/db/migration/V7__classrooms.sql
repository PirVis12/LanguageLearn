-- The account that creates a classroom is its teacher.
create table classroom (
  id bigint auto_increment primary key,
  account_id bigint not null,
  name varchar(40) not null,
  code char(8) character set ascii collate ascii_bin not null unique,
  created_at datetime(6) not null,
  foreign key (account_id) references account (id) on delete cascade
) character set utf8mb4;

-- A child whose parent has asked to join. The key is the child alone, so it has one classroom.
create table pupil (
  child_id bigint primary key,
  classroom_id bigint not null,
  -- Whether the teacher has said yes. The stars may only be shown after that.
  accepted boolean not null,
  foreign key (child_id) references child (id) on delete cascade,
  foreign key (classroom_id) references classroom (id) on delete cascade
) character set utf8mb4;
