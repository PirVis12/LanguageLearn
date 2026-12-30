package com.languagelearn.account;

import static org.assertj.core.api.Assertions.assertThat;

import com.languagelearn.TestcontainersConfiguration;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;
import org.springframework.boot.jdbc.test.autoconfigure.JdbcTest;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

@JdbcTest
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@Import(TestcontainersConfiguration.class)
class ResetPasswordCommandTest {
  private static final String PASSWORD = "another long password";

  @Autowired JdbcTemplate jdbc;
  @Autowired PlatformTransactionManager transactions;

  private final PasswordEncoder passwords = SecurityConfig.passwordEncoder();
  private final List<String> shown = new ArrayList<>();

  @BeforeEach
  void twoAccountsThatAreLoggedIn() {
    for (String username : List.of("parent", "pärent")) {
      jdbc.update(
          "insert into account (username, password_hash, created_at) values (?, 'old', now())",
          username);
      jdbc.update(
          "insert into SPRING_SESSION values (uuid(), uuid(), 0, 0, 1, 9999999999999, ?)",
          username);
    }
  }

  @Test
  void replacesThePasswordAndLogsOutOnlyThatAccount() {
    run(" Parent ", PASSWORD, PASSWORD);

    assertThat(passwords.matches(PASSWORD, hashOf("parent"))).isTrue();
    assertThat(hashOf("pärent")).isEqualTo("old");
    assertThat(jdbc.queryForList("select PRINCIPAL_NAME from SPRING_SESSION", String.class))
        .containsExactly("pärent");
    assertThat(shown.getFirst()).contains("parent", "pärent");
    assertThat(shown).noneMatch(line -> line.contains(PASSWORD));
  }

  @Test
  void changesNothingWhenAnAnswerIsWrong() {
    run("nobody");
    run("parent", "too short");
    run("parent", PASSWORD, "something else");

    assertThat(shown).filteredOn(line -> line.contains("Nothing was changed")).hasSize(3);
    assertThat(hashOf("parent")).isEqualTo("old");
  }

  private String hashOf(String username) {
    return jdbc.queryForObject(
        "select password_hash from account where username = ?", String.class, username);
  }

  private void run(String... answers) {
    var left = new ArrayDeque<>(List.of(answers));
    var terminal =
        new ResetPasswordCommand.Terminal() {
          @Override
          public void print(String line) {
            shown.add(line);
          }

          @Override
          public String ask(String question) {
            return left.remove();
          }

          @Override
          public String askSecretly(String question) {
            return left.remove();
          }
        };
    new ResetPasswordCommand(
            new StoredAccounts(JdbcClient.create(jdbc)),
            passwords,
            new TransactionTemplate(transactions),
            terminal)
        .run();
  }
}
