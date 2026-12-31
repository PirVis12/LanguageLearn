package com.languagelearn.account;

import com.languagelearn.child.ChildService;
import com.languagelearn.classroom.ClassroomService;
import com.languagelearn.classroom.Membership;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;

/** What an adult can do with their own account after logging in. */
@Service
public class AccountControl {
  private final StoredAccounts accounts;
  private final ChildService children;
  private final ClassroomService classrooms;
  private final ThrottledLogin login;
  private final PasswordEncoder passwords;
  private final TransactionTemplate transaction;

  public AccountControl(
      StoredAccounts accounts,
      ChildService children,
      ClassroomService classrooms,
      ThrottledLogin login,
      PasswordEncoder passwords,
      TransactionTemplate transaction) {
    this.accounts = accounts;
    this.children = children;
    this.classrooms = classrooms;
    this.login = login;
    this.passwords = passwords;
    this.transaction = transaction;
  }

  public AccountData findEverything(AccountUser user) {
    long account = user.getAccountId();
    var joined =
        classrooms.findMemberships(account).stream()
            .collect(Collectors.toMap(Membership::childId, Function.identity()));
    var childData =
        children.findAll(account).stream()
            .map(child ->
                new AccountData.ChildData(
                    child.nickname(),
                    child.animal(),
                    children.findResults(account, child.id()),
                    toData(joined.get(child.id()))))
            .toList();
    return new AccountData(
        user.getUsername(),
        accounts.createdAt(account),
        accounts.findLogins(user.getUsername()),
        childData,
        classrooms.findData(account));
  }

  private static AccountData.JoinedClassroom toData(Membership joined) {
    if (joined == null) return null;
    return new AccountData.JoinedClassroom(joined.classroom(), joined.teacher(), joined.accepted());
  }

  /** Logs out everywhere, also here. */
  public void changePassword(AccountUser user, PasswordRequest request) {
    String next = request.newPassword() == null ? "" : request.newPassword();
    AccountService.requireGoodPassword(next);
    requirePassword(user, request);
    String hash = passwords.encode(next);
    boolean changed =
        Boolean.TRUE.equals(
            transaction.execute(
                status -> accounts.changePassword(user.getAccountId(), user.getUsername(), hash)));
    if (!changed) throw new BadCredentialsException("The account was deleted");
  }

  public void delete(AccountUser user, PasswordRequest request) {
    requirePassword(user, request);
    transaction.executeWithoutResult(
        status -> accounts.delete(user.getAccountId(), user.getUsername()));
  }

  /**
   * With the same wait as at login, since a child can use a computer where an adult is logged in.
   */
  private void requirePassword(AccountUser user, PasswordRequest request) {
    login.authenticate(
        UsernamePasswordAuthenticationToken.unauthenticated(
            user.getUsername(), request.password()));
  }
}
