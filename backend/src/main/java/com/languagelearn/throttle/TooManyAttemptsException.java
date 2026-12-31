package com.languagelearn.throttle;

import java.time.Duration;
import org.springframework.security.core.AuthenticationException;

public class TooManyAttemptsException extends AuthenticationException {
  private final Duration wait;

  public TooManyAttemptsException(Duration wait) {
    super("Too many attempts");
    this.wait = wait;
  }

  /** Rounded up, so that trying again after this many seconds works. */
  public long seconds() {
    return wait.plusMillis(999).toSeconds();
  }
}
