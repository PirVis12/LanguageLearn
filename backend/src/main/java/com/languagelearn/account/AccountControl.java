package com.languagelearn.account;

import com.languagelearn.child.ChildService;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;

/** What an adult can do with their own account after logging in. */
@Service
public class AccountControl {
  private final StoredAccounts accounts;
  private final ChildService children;
  private final ThrottledLogin login;
  private final PasswordEncoder passwords;
  private final TransactionTemplate transaction;

  public AccountControl(
      StoredAccounts accounts,
      ChildService children,
      ThrottledLogin login,
      PasswordEncoder passwords,
      TransactionTemplate transaction) {
    this.accounts = accounts;
    this.children = children;
    this.login = login;
    this.passwords = passwords;
    this.transaction = transaction;
  }

  public AccountData findEverything(String username) {
    var childData =
        children.findAll(username).stream()
            .map(child ->
                new AccountData.ChildData(
                    child.nickname(), child.animal(), children.findResults(username, child.id())))
            .toList();
    return new AccountData(
        username, accounts.createdAt(username), accounts.findLogins(username), childData);
  }

  /**
   * @param session stays logged in, and all others are logged out
   */
  public void changePassword(String username, PasswordRequest request, String session) {
    String next = request.newPassword() == null ? "" : request.newPassword();
    AccountService.requireGoodPassword(next);
    requirePassword(username, request);
    String hash = passwords.encode(next);
    transaction.executeWithoutResult(status -> accounts.changePassword(username, hash, session));
  }

  public void delete(String username, PasswordRequest request) {
    requirePassword(username, request);
    transaction.executeWithoutResult(status -> accounts.delete(username));
  }

  /**
   * With the same wait as at login, since a child can use a computer where an adult is logged in.
   */
  private void requirePassword(String username, PasswordRequest request) {
    login.authenticate(
        UsernamePasswordAuthenticationToken.unauthenticated(username, request.password()));
  }
}
