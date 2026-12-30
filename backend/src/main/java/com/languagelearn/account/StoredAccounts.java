package com.languagelearn.account;

import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.List;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

/**
 * Accounts together with their logins, which Spring Session stores by username. They must change in
 * one transaction: a login that is left could be used by whoever takes the username next. Also used
 * by {@link ResetPasswordCommand}, without the rest of the app.
 */
@Repository
public class StoredAccounts {
  /** Compared exactly. The table would otherwise treat a and å as the same letter. */
  private static final String LOGINS =
      " from SPRING_SESSION where PRINCIPAL_NAME = :username collate utf8mb4_bin";

  private final JdbcClient jdbc;

  public StoredAccounts(JdbcClient jdbc) {
    this.jdbc = jdbc;
  }

  public List<String> findUsernames() {
    return jdbc.sql("select username from account order by username").query(String.class).list();
  }

  public Instant createdAt(String username) {
    return jdbc.sql("select created_at from account where username = :username")
        .param("username", username)
        .query((row, number) -> row.getObject(1, LocalDateTime.class))
        .single()
        .toInstant(ZoneOffset.UTC);
  }

  public List<AccountData.Login> findLogins(String username) {
    return jdbc.sql("select CREATION_TIME, LAST_ACCESS_TIME" + LOGINS + " and EXPIRY_TIME > :now")
        .param("username", username)
        .param("now", System.currentTimeMillis())
        .query((row, number) ->
            new AccountData.Login(
                Instant.ofEpochMilli(row.getLong(1)), Instant.ofEpochMilli(row.getLong(2))))
        .list();
  }

  /**
   * @param keep the id of a session that stays logged in, or an empty text for none
   */
  public void changePassword(String username, String hash, String keep) {
    jdbc.sql("update account set password_hash = :hash where username = :username")
        .param("hash", hash)
        .param("username", username)
        .update();
    jdbc.sql("delete" + LOGINS + " and SESSION_ID <> :keep")
        .param("username", username)
        .param("keep", keep)
        .update();
  }

  /** The children and their stars go with the account, see V6__children.sql. */
  public void delete(String username) {
    jdbc.sql("delete from account where username = :username").param("username", username).update();
    jdbc.sql("delete" + LOGINS).param("username", username).update();
  }
}
