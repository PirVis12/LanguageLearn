package com.languagelearn.throttle;

import java.time.Duration;
import java.time.Instant;
import java.time.InstantSource;
import java.util.HashMap;
import java.util.Map;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

/**
 * Slows down guessing of passwords and classroom codes. After five attempts for a username, or for
 * another key that cannot be one, each new attempt has to wait, twice as long as the last.
 * Usernames that do not exist are treated the same, so that nobody learns which do. It is kept in
 * memory, so a restart of the app starts again.
 */
@Component
public class AttemptThrottle {
  private static final int FREE_ATTEMPTS = 5;
  private static final Duration FIRST_WAIT = Duration.ofSeconds(30);
  private static final Duration LONGEST_WAIT = Duration.ofMinutes(15);
  private static final Duration FORGET_AFTER = Duration.ofHours(1);

  /**
   * So that made-up usernames cannot fill the memory. When it is full, new ones share a counter.
   */
  private static final int MAX_USERNAMES = 10_000;

  /** Cannot be a username. */
  private static final String SHARED = "";

  private record Attempts(int count, Instant last, Instant waitUntil) {}

  private final InstantSource clock;
  private final Map<String, Attempts> attempts = new HashMap<>();

  @Autowired
  public AttemptThrottle() {
    this(InstantSource.system());
  }

  AttemptThrottle(InstantSource clock) {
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
    String key = keyFor(username, now);
    Attempts before = attempts.get(key);
    if (before != null && now.isBefore(before.waitUntil())) {
      return Duration.between(now, before.waitUntil());
    }
    boolean fresh = before == null || isOld(before, now);
    int count = fresh ? 1 : before.count() + 1;
    attempts.put(key, new Attempts(count, now, now.plus(waitAfter(count))));
    return Duration.ZERO;
  }

  public synchronized void succeeded(String username) {
    attempts.remove(username);
  }

  /**
   * This attempt was right, but it says nothing about the earlier ones. For what somebody can get
   * right on purpose between two guesses.
   */
  public synchronized void takeBack(String key) {
    // Where tryAttempt counted it, also when there was no room for the key.
    attempts.computeIfPresent(
        attempts.containsKey(key) ? key : SHARED,
        (same, now) ->
            now.count() == 1 ? null : new Attempts(now.count() - 1, now.last(), now.last()));
  }

  private static Duration waitAfter(int count) {
    if (count < FREE_ATTEMPTS) return Duration.ZERO;
    int doublings = Math.min(count - FREE_ATTEMPTS, 10);
    Duration wait = FIRST_WAIT.multipliedBy(1L << doublings);
    return wait.compareTo(LONGEST_WAIT) > 0 ? LONGEST_WAIT : wait;
  }

  /** Nothing is removed early to make room, because that would give the username new attempts. */
  private String keyFor(String username, Instant now) {
    if (attempts.containsKey(username) || attempts.size() < MAX_USERNAMES) return username;
    attempts.values().removeIf(old -> isOld(old, now));
    return attempts.size() < MAX_USERNAMES ? username : SHARED;
  }

  private static boolean isOld(Attempts attempts, Instant now) {
    return !now.isBefore(attempts.last().plus(FORGET_AFTER));
  }
}
