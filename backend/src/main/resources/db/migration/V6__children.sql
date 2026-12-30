-- All that is stored about a child: a nickname, an animal, and stars.
create table child (
  id bigint auto_increment primary key,
  account_id bigint not null,
  nickname varchar(20) not null,
  animal varchar(20) not null,
  unique (account_id, animal),
  foreign key (account_id) references account (id) on delete cascade
) character set utf8mb4;

-- The lesson has no foreign key on purpose: lessons are deleted and added again at every start, and
-- the stars must also survive that a lesson is hidden for a while.
create table lesson_result (
  child_id bigint not null,
  track varchar(20) not null,
  lesson_id varchar(50) not null,
  stars tinyint not null,
  finished_on date not null,
  primary key (child_id, track, lesson_id),
  foreign key (child_id) references child (id) on delete cascade
) character set utf8mb4;
