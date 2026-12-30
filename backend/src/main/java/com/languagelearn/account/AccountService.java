package com.languagelearn.account;

import java.nio.charset.StandardCharsets;
import java.text.Normalizer;
import java.time.Instant;
import java.util.Locale;
import java.util.regex.Pattern;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
public class AccountService {
  static final int MIN_PASSWORD_LENGTH = 12;

  /** Bcrypt ignores the rest. */
  static final int MAX_PASSWORD_BYTES = 72;

  /** Letters in any script, with their marks. */
  private static final Pattern USERNAME = Pattern.compile("[\\p{L}\\p{M}\\p{N}._-]{3,30}");

  private final AccountRepository accounts;
  private final PasswordEncoder passwords;
  private final LoginThrottle throttle;

  public AccountService(
      AccountRepository accounts, PasswordEncoder passwords, LoginThrottle throttle) {
    this.accounts = accounts;
    this.passwords = passwords;
    this.throttle = throttle;
  }

  public AccountResponse create(CreateAccountRequest request) {
    String username = normalize(request.username());
    String password = request.password() == null ? "" : request.password();
    if (!isUsername(username)) {
      throw new InvalidAccountException("The username must be 3-30 letters or digits");
    }
    requireGoodPassword(password);
    var account = new Account(username, passwords.encode(password), Instant.now());
    try {
      accounts.saveAndFlush(account);
    } catch (DataIntegrityViolationException e) {
      throw new UsernameTakenException();
    }
    // Attempts from before the account existed say nothing about its password.
    throttle.succeeded(username);
    return new AccountResponse(username);
  }

  /** For Spring Security. */
  public UserDetails findUser(String username) {
    return accounts
        .findByUsername(normalize(username))
        .map(account ->
            User.withUsername(account.getUsername())
                .password(account.getPasswordHash())
                .authorities("ACCOUNT")
                .build())
        .orElseThrow(() -> new UsernameNotFoundException("No such account"));
  }

  static void requireGoodPassword(String password) {
    if (password.codePointCount(0, password.length()) < MIN_PASSWORD_LENGTH
        || password.getBytes(StandardCharsets.UTF_8).length > MAX_PASSWORD_BYTES) {
      throw new InvalidAccountException("The password is too short or too long");
    }
  }

  static boolean isUsername(String normalized) {
    return USERNAME.matcher(normalized).matches();
  }

  /**
   * Capitals and spaces around a username make no difference. The spaces go last, because NFKC
   * turns other kinds of space into ordinary ones.
   */
  static String normalize(String username) {
    if (username == null) return "";
    return Normalizer.normalize(username, Normalizer.Form.NFKC).toLowerCase(Locale.ROOT).strip();
  }
}
