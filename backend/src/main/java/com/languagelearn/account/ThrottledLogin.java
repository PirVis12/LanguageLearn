package com.languagelearn.account;

import java.time.Duration;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/** Spring's own check of username and password, but only when the throttle allows it. */
@Component
public class ThrottledLogin extends DaoAuthenticationProvider {
  private final LoginThrottle throttle;

  public ThrottledLogin(
      AccountService accounts, PasswordEncoder passwords, LoginThrottle throttle) {
    super(accounts::findUser);
    setPasswordEncoder(passwords);
    this.throttle = throttle;
  }

  @Override
  public Authentication authenticate(Authentication login) {
    String username = AccountService.normalize(login.getName());
    Duration wait = throttle.tryAttempt(username);
    if (wait.isPositive()) throw new TooManyAttemptsException(wait);
    Authentication result = super.authenticate(login);
    throttle.succeeded(username);
    return result;
  }
}
