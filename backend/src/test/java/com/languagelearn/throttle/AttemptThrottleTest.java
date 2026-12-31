package com.languagelearn.throttle;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Duration;
import java.time.Instant;
import org.junit.jupiter.api.Test;

class AttemptThrottleTest {
  private Instant now = Instant.parse("2026-01-01T00:00:00Z");
  private final AttemptThrottle throttle = new AttemptThrottle(() -> now);

  @Test
  void theWaitDoublesUpToFifteenMinutes() {
    for (int i = 0; i < 4; i++) assertThat(throttle.tryAttempt("a")).isZero();

    for (int seconds : new int[] {30, 60, 120, 240, 480, 900, 900}) {
      assertThat(throttle.tryAttempt("a")).isZero();
      assertThat(throttle.tryAttempt("a")).isEqualTo(Duration.ofSeconds(seconds));
      now = now.plusSeconds(seconds);
    }
  }

  @Test
  void anAttemptDuringTheWaitDoesNotMakeItLonger() {
    for (int i = 0; i < 5; i++) throttle.tryAttempt("a");
    now = now.plusSeconds(20);

    assertThat(throttle.tryAttempt("a")).isEqualTo(Duration.ofSeconds(10));
  }

  @Test
  void anAttemptThatIsTakenBackCountsNeitherForNorAgainst() {
    for (int i = 0; i < 20; i++) {
      assertThat(throttle.tryAttempt("a")).isZero();
      throttle.takeBack("a");
    }
    for (int i = 0; i < 4; i++) throttle.tryAttempt("a");
    throttle.tryAttempt("a");
    throttle.takeBack("a");

    assertThat(throttle.tryAttempt("a")).isZero();
    assertThat(throttle.tryAttempt("a")).isEqualTo(Duration.ofSeconds(30));
  }

  @Test
  void anAttemptIsAlsoTakenBackWhenItIsCountedTogetherWithOthers() {
    for (int i = 0; i < 10_000; i++) throttle.tryAttempt("made-up-" + i);
    for (int i = 0; i < 20; i++) {
      assertThat(throttle.tryAttempt("new-" + i)).isZero();
      throttle.takeBack("new-" + i);
    }
  }

  @Test
  void otherUsernamesAreNotAffected() {
    for (int i = 0; i < 5; i++) throttle.tryAttempt("a");

    assertThat(throttle.tryAttempt("b")).isZero();
  }

  @Test
  void manyOtherUsernamesDoNotEndTheWait() {
    for (int i = 0; i < 5; i++) throttle.tryAttempt("a");
    for (int i = 0; i < 20_000; i++) throttle.tryAttempt("made-up-" + i);

    assertThat(throttle.tryAttempt("a")).isPositive();
  }

  @Test
  void whenTooManyUsernamesAreRememberedNewOnesShareTheirAttempts() {
    for (int i = 0; i < 10_000; i++) throttle.tryAttempt("made-up-" + i);
    for (int i = 0; i < 5; i++) assertThat(throttle.tryAttempt("new-" + i)).isZero();
    throttle.succeeded("new-1");
    assertThat(throttle.tryAttempt("b")).isPositive();

    now = now.plus(Duration.ofHours(1));
    assertThat(throttle.tryAttempt("b")).isZero();
  }

  @Test
  void aRightPasswordAndAnHourWithoutAttemptsStartAgain() {
    for (int i = 0; i < 5; i++) throttle.tryAttempt("a");
    throttle.succeeded("a");
    for (int i = 0; i < 5; i++) assertThat(throttle.tryAttempt("a")).isZero();

    now = now.plus(Duration.ofHours(1));
    for (int i = 0; i < 5; i++) assertThat(throttle.tryAttempt("a")).isZero();
  }
}
