create table theme (
  id varchar(50) primary key,
  position int not null,
  name_nb varchar(100) not null,
  name_en varchar(100) not null,
  picture varchar(200) not null
) character set utf8mb4;

create table lesson (
  id varchar(50) primary key,
  theme_id varchar(50) not null,
  position int not null,
  foreign key (theme_id) references theme (id)
) character set utf8mb4;

create table word (
  id varchar(50) primary key,
  lesson_id varchar(50) not null,
  position int not null,
  tamil varchar(100) not null,
  latin varchar(100) not null,
  meaning_nb varchar(100) not null,
  meaning_en varchar(100) not null,
  picture varchar(200) not null,
  audio varchar(200),
  approved boolean not null,
  foreign key (lesson_id) references lesson (id)
) character set utf8mb4;
