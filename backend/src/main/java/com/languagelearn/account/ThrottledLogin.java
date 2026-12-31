package com.languagelearn.account;

import com.languagelearn.throttle.AttemptThrottle;
import com.languagelearn.throttle.TooManyAttemptsException;
import java.time.Duration;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/** Spring's own check of username and password, but only when the throttle allows it. */
@Component
public class ThrottledLogin extends DaoAuthenticationProvider {
  private final AttemptThrottle throttle;

  public ThrottledLogin(
      AccountService accounts, PasswordEncoder passwords, AttemptThrottle throttle) {
    super(accounts::findUser);
    setPasswordEncoder(passwords);
    this.throttle = throttle;
  }

  @Override
  public Authentication authenticate(Authentication login) {
    String username = AccountService.normalize(login.getName());
    // No account can have such a name. MySQL is less strict than the throttle about what is the
    // same
    // name, so it must not be asked.
    if (!AccountService.isUsername(username)) throw new BadCredentialsException("Not a username");
    Duration wait = throttle.tryAttempt(username);
    if (wait.isPositive()) throw new TooManyAttemptsException(wait);
    Authentication result = super.authenticate(login);
    throttle.succeeded(username);
    return result;
  }
}
