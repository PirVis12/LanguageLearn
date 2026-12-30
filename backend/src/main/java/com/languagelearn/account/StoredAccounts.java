package com.languagelearn.account;

import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.List;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

/**
 * Accounts together with their logins, which Spring Session stores by username. Logins that are
 * missed here are refused by {@link LoginCheck}. Also used by {@link ResetPasswordCommand}, without
 * the rest of the app.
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

  /** Whether the account still exists, with the password it had at the login. */
  boolean isCurrent(AccountUser user) {
    return jdbc.sql("select password_hash from account where id = :id")
        .param("id", user.accountId())
        .query(String.class)
        .optional()
        .filter(user::hasPassword)
        .isPresent();
  }

  /** Logs out everywhere. */
  public void changePassword(String username, String hash) {
    jdbc.sql("update account set password_hash = :hash where username = :username")
        .param("hash", hash)
        .param("username", username)
        .update();
    jdbc.sql("delete" + LOGINS).param("username", username).update();
  }

  /** The children and their stars go with the account, see V6__children.sql. */
  public void delete(String username) {
    jdbc.sql("delete from account where username = :username").param("username", username).update();
    jdbc.sql("delete" + LOGINS).param("username", username).update();
  }
}
