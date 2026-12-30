package com.languagelearn.account;

import java.io.Console;
import java.util.List;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.datasource.DataSourceTransactionManager;
import org.springframework.jdbc.datasource.DriverManagerDataSource;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Replaces a forgotten password, because the app cannot send email. Start it with {@code
 * scripts/reset-password.sh}. Whoever can read the password of the database can do this.
 */
public class ResetPasswordCommand {
  /** Where the questions are answered. */
  interface Terminal {
    void print(String line);

    String ask(String question);

    /** Does not show what is written. */
    String askSecretly(String question);
  }

  private final StoredAccounts accounts;
  private final PasswordEncoder passwords;
  private final TransactionTemplate transaction;
  private final Terminal terminal;

  ResetPasswordCommand(
      StoredAccounts accounts,
      PasswordEncoder passwords,
      TransactionTemplate transaction,
      Terminal terminal) {
    this.accounts = accounts;
    this.passwords = passwords;
    this.transaction = transaction;
    this.terminal = terminal;
  }

  public static void main(String[] args) {
    Console console = System.console();
    if (console == null || !console.isTerminal()) {
      System.err.println("Run this in a terminal, so that the password is not shown.");
      System.exit(1);
    }
    var database =
        new DriverManagerDataSource(
            System.getenv("DATABASE_URL"),
            System.getenv("MYSQL_USER"),
            System.getenv("MYSQL_PASSWORD"));
    new ResetPasswordCommand(
            new StoredAccounts(JdbcClient.create(database)),
            SecurityConfig.passwordEncoder(),
            new TransactionTemplate(new DataSourceTransactionManager(database)),
            new ConsoleTerminal(console))
        .run();
  }

  void run() {
    List<String> usernames = accounts.findUsernames();
    if (usernames.isEmpty()) {
      terminal.print("There are no accounts.");
      return;
    }
    terminal.print("Accounts: " + String.join(", ", usernames));
    String username = AccountService.normalize(terminal.ask("Which account? "));
    if (!usernames.contains(username)) {
      terminal.print("There is no such account. Nothing was changed.");
      return;
    }
    String password = terminal.askSecretly("New password, at least 12 characters: ");
    try {
      AccountService.requireGoodPassword(password);
    } catch (InvalidAccountException e) {
      terminal.print(e.getMessage() + ". Nothing was changed.");
      return;
    }
    if (!password.equals(terminal.askSecretly("The same password again: "))) {
      terminal.print("The passwords are different. Nothing was changed.");
      return;
    }
    String hash = passwords.encode(password);
    transaction.executeWithoutResult(
        status -> accounts.changePassword(accounts.findId(username), username, hash));
    terminal.print("The password is changed, and the account is logged out everywhere.");
    terminal.print("If the app says that you must wait, restart it.");
  }

  private record ConsoleTerminal(Console console) implements Terminal {
    @Override
    public void print(String line) {
      console.printf("%s%n", line);
    }

    @Override
    public String ask(String question) {
      return console.readLine("%s", question);
    }

    @Override
    public String askSecretly(String question) {
      char[] answer = console.readPassword("%s", question);
      return answer == null ? "" : new String(answer);
    }
  }
}
