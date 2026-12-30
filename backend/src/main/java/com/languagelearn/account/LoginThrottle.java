package com.languagelearn.account;

import java.time.Duration;
import java.time.Instant;
import java.time.InstantSource;
import java.util.LinkedHashMap;
import java.util.Map;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

/**
 * Slows down guessing. After five attempts for a username, each new one has to wait, twice as long
 * as the last. Usernames that do not exist are treated the same, so that nobody learns which do. It
 * is kept in memory, so a restart of the app starts again.
 */
@Component
public class LoginThrottle {
  private static final int FREE_ATTEMPTS = 5;
  private static final Duration FIRST_WAIT = Duration.ofSeconds(30);
  private static final Duration LONGEST_WAIT = Duration.ofMinutes(15);
  private static final Duration FORGET_AFTER = Duration.ofHours(1);

  /** So that made-up usernames cannot fill the memory. */
  private static final int MAX_USERNAMES = 10_000;

  private record Attempts(int count, Instant last, Instant waitUntil) {}

  private final InstantSource clock;
  private final Map<String, Attempts> attempts =
      new LinkedHashMap<>(16, 0.75f, true) {
        @Override
        protected boolean removeEldestEntry(Map.Entry<String, Attempts> eldest) {
          return size() > MAX_USERNAMES;
        }
      };

  @Autowired
  public LoginThrottle() {
    this(InstantSource.system());
  }

  LoginThrottle(InstantSource clock) {
    this.clock = clock;
  }

  /**
   * Call before checking the password. The attempt counts as wrong until {@link #succeeded}, so
   * many attempts at the same time do not get past the limit.
   *
   * @return zero if the password may be checked, otherwise how long to wait
   */
  public synchronized Duration tryAttempt(String username) {
    Instant now = clock.instant();
    Attempts before = attempts.get(key(username));
    if (before != null && now.isBefore(before.waitUntil())) {
      return Duration.between(now, before.waitUntil());
    }
    boolean fresh = before == null || !now.isBefore(before.last().plus(FORGET_AFTER));
    int count = fresh ? 1 : before.count() + 1;
    attempts.put(key(username), new Attempts(count, now, now.plus(waitAfter(count))));
    return Duration.ZERO;
  }

  public synchronized void succeeded(String username) {
    attempts.remove(key(username));
  }

  private static Duration waitAfter(int count) {
    if (count < FREE_ATTEMPTS) return Duration.ZERO;
    int doublings = Math.min(count - FREE_ATTEMPTS, 10);
    Duration wait = FIRST_WAIT.multipliedBy(1L << doublings);
    return wait.compareTo(LONGEST_WAIT) > 0 ? LONGEST_WAIT : wait;
  }

  /** Longer than any real username, but never as long as somebody wants to send. */
  private static String key(String username) {
    return username.length() > 50 ? username.substring(0, 50) : username;
  }
}
