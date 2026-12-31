package com.languagelearn.classroom;

import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.stereotype.Repository;

/**
 * Every query takes the id of the account that asks, as in ChildRepository: a teacher reaches only
 * their own classrooms, and a parent only their own children. The one exception is looking for a
 * code.
 */
@Repository
public class ClassroomRepository {
  private static final String OWN_CLASSROOM = " where id = :classroom and account_id = :teacher";

  private static final String OWN_PUPIL =
      " where child_id = :child and classroom_id in (select id from classroom"
          + OWN_CLASSROOM
          + ")";

  private final JdbcClient jdbc;

  public ClassroomRepository(JdbcClient jdbc) {
    this.jdbc = jdbc;
  }

  record Row(long id, String name, String code, LocalDateTime createdAt) {
    Instant created() {
      return createdAt.toInstant(ZoneOffset.UTC);
    }
  }

  public List<Row> findAll(long teacher) {
    return jdbc.sql(
            "select id, name, code, created_at from classroom where account_id = :teacher"
                + " order by id")
        .param("teacher", teacher)
        .query(Row.class)
        .list();
  }

  public List<Pupil> findPupils(long teacher, long classroom) {
    return jdbc.sql(
            "select child.id as child_id, nickname, animal, accepted from pupil"
                + " join child on child.id = pupil.child_id where classroom_id in"
                + " (select id from classroom"
                + OWN_CLASSROOM
                + ") order by accepted, nickname, child.id")
        .param("classroom", classroom)
        .param("teacher", teacher)
        .query(Pupil.class)
        .list();
  }

  public boolean isOwn(long teacher, long classroom) {
    return jdbc.sql("select id from classroom" + OWN_CLASSROOM)
        .param("classroom", classroom)
        .param("teacher", teacher)
        .query(Long.class)
        .optional()
        .isPresent();
  }

  /** Only of those who are accepted. */
  public List<PupilResult> findResults(long teacher, long classroom) {
    return jdbc.sql(
            "select pupil.child_id, track, lesson_id, stars from pupil"
                + " join lesson_result on lesson_result.child_id = pupil.child_id"
                + " where accepted and classroom_id in (select id from classroom"
                + OWN_CLASSROOM
                + ") order by pupil.child_id, track, lesson_id")
        .param("classroom", classroom)
        .param("teacher", teacher)
        .query(PupilResult.class)
        .list();
  }

  /** Locks the account, so that two requests at the same time cannot both be the last allowed. */
  public int countForUpdate(long teacher) {
    jdbc.sql("select id from account where id = :teacher for update")
        .param("teacher", teacher)
        .query(Long.class)
        .optional();
    return jdbc.sql("select count(*) from classroom where account_id = :teacher")
        .param("teacher", teacher)
        .query(Integer.class)
        .single();
  }

  public long add(long teacher, String name, String code) {
    var key = new GeneratedKeyHolder();
    jdbc.sql(
            "insert into classroom (account_id, name, code, created_at)"
                + " values (:teacher, :name, :code, :now)")
        .param("teacher", teacher)
        .param("name", name)
        .param("code", code)
        .param("now", LocalDateTime.now(ZoneOffset.UTC))
        .update(key, "id");
    return key.getKeyAs(Number.class).longValue();
  }

  public boolean rename(long teacher, long classroom, String name) {
    return jdbc.sql("update classroom set name = :name" + OWN_CLASSROOM)
            .param("name", name)
            .param("classroom", classroom)
            .param("teacher", teacher)
            .update()
        > 0;
  }

  public boolean changeCode(long teacher, long classroom, String code) {
    return jdbc.sql("update classroom set code = :code" + OWN_CLASSROOM)
            .param("code", code)
            .param("classroom", classroom)
            .param("teacher", teacher)
            .update()
        > 0;
  }

  /** The pupils go with it, but not the children or their stars. */
  public boolean remove(long teacher, long classroom) {
    return jdbc.sql("delete from classroom" + OWN_CLASSROOM)
            .param("classroom", classroom)
            .param("teacher", teacher)
            .update()
        > 0;
  }

  public boolean accept(long teacher, long classroom, long child) {
    return jdbc.sql("update pupil set accepted = true" + OWN_PUPIL)
            .param("child", child)
            .param("classroom", classroom)
            .param("teacher", teacher)
            .update()
        > 0;
  }

  public boolean removePupil(long teacher, long classroom, long child) {
    return jdbc.sql("delete from pupil" + OWN_PUPIL)
            .param("child", child)
            .param("classroom", classroom)
            .param("teacher", teacher)
            .update()
        > 0;
  }

  public Optional<Invitation> findByCode(String code) {
    return jdbc.sql(
            "select name as classroom, username as teacher from classroom"
                + " join account on account.id = account_id where code = :code")
        .param("code", code)
        .query(Invitation.class)
        .optional();
  }

  /** False if no classroom has the code. */
  public boolean ask(long parent, long child, String code) {
    return jdbc.sql(
                "insert into pupil (child_id, classroom_id, accepted)"
                    + " select child.id, classroom.id, false from child, classroom"
                    + " where child.id = :child and child.account_id = :parent and code = :code")
            .param("child", child)
            .param("parent", parent)
            .param("code", code)
            .update()
        > 0;
  }

  public void leave(long parent, long child) {
    jdbc.sql(
            "delete from pupil where child_id in"
                + " (select id from child where id = :child and account_id = :parent)")
        .param("child", child)
        .param("parent", parent)
        .update();
  }

  public List<Membership> findMemberships(long parent) {
    return jdbc.sql(
            "select child.id as child_id, classroom.name as classroom, username as teacher,"
                + " accepted from pupil join child on child.id = child_id"
                + " join classroom on classroom.id = classroom_id"
                + " join account on account.id = classroom.account_id"
                + " where child.account_id = :parent order by child.id")
        .param("parent", parent)
        .query(Membership.class)
        .list();
  }
}
