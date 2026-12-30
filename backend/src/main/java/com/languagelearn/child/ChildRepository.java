package com.languagelearn.child;

import java.sql.Date;
import java.util.List;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.stereotype.Repository;

/**
 * Every query takes the id of the account that asks, so that none can reach a child of another
 * account. Not the username, because somebody else can take that after an account is deleted. SQL
 * and not JPA, because MySQL can keep the best stars in one step, also when two requests come at
 * the same time.
 */
@Repository
public class ChildRepository {
  private static final String OWN_CHILD = " where id = :child and account_id = :account";

  private final JdbcClient jdbc;

  public ChildRepository(JdbcClient jdbc) {
    this.jdbc = jdbc;
  }

  public List<Child> findAll(long account) {
    return jdbc.sql(
            "select id, nickname, animal from child where account_id = :account order by id")
        .param("account", account)
        .query(Child.class)
        .list();
  }

  /** Locks the child, so that it cannot be removed before the transaction is done. */
  public boolean lock(long account, long child) {
    return jdbc.sql("select id from child" + OWN_CHILD + " for update")
        .param("child", child)
        .param("account", account)
        .query(Long.class)
        .optional()
        .isPresent();
  }

  public long add(long account, String nickname, String animal) {
    var key = new GeneratedKeyHolder();
    jdbc.sql(
            "insert into child (account_id, nickname, animal)"
                + " values (:account, :nickname, :animal)")
        .param("account", account)
        .param("nickname", nickname)
        .param("animal", animal)
        .update(key, "id");
    return key.getKeyAs(Number.class).longValue();
  }

  public void change(long account, Child child) {
    jdbc.sql("update child set nickname = :nickname, animal = :animal" + OWN_CHILD)
        .param("child", child.id())
        .param("account", account)
        .param("nickname", child.nickname())
        .param("animal", child.animal())
        .update();
  }

  public void remove(long account, long child) {
    jdbc.sql("delete from child" + OWN_CHILD)
        .param("child", child)
        .param("account", account)
        .update();
  }

  public List<LessonResult> findResults(long account, long child) {
    return jdbc.sql(
            "select track, lesson_id, stars, finished_on from lesson_result where child_id in"
                + " (select id from child"
                + OWN_CHILD
                + ")")
        .param("child", child)
        .param("account", account)
        .query(LessonResult.class)
        .list();
  }

  public void keepBest(long account, long child, LessonResult result) {
    jdbc.sql(
            "insert into lesson_result (child_id, track, lesson_id, stars, finished_on)"
                + " select own.id, :track, :lesson, :stars, :finishedOn from (select id from child"
                + OWN_CHILD
                + ") own on duplicate key update"
                + " stars = greatest(lesson_result.stars, values(stars)),"
                + " finished_on = greatest(lesson_result.finished_on, values(finished_on))")
        .param("child", child)
        .param("account", account)
        .param("track", result.track())
        .param("lesson", result.lessonId())
        .param("stars", result.stars())
        .param("finishedOn", Date.valueOf(result.finishedOn()))
        .update();
  }

  public void removeResults(long account, long child) {
    jdbc.sql("delete from lesson_result where child_id in (select id from child" + OWN_CHILD + ")")
        .param("child", child)
        .param("account", account)
        .update();
  }
}
