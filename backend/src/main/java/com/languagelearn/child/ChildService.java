package com.languagelearn.child;

import java.util.List;
import java.util.Set;
import java.util.regex.Pattern;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class ChildService {
  /** The same as in frontend/src/features/players/animals.ts, which has the drawings. */
  static final Set<String> ANIMALS =
      Set.of("parrot", "monkey", "peacock", "crab", "turtle", "owl", "cat", "fish");

  /** Anything that can be shown on one line. */
  private static final Pattern NICKNAME = Pattern.compile("\\P{Cc}{1,20}");

  /** Not checked against the maps and lessons, because a lesson can be hidden for a while. */
  private static final Pattern TRACK = Pattern.compile("[a-z]{1,20}");

  private static final Pattern LESSON = Pattern.compile("[a-z0-9-]{1,50}");

  private final ChildRepository children;

  public ChildService(ChildRepository children) {
    this.children = children;
  }

  @Transactional(readOnly = true)
  public List<Child> findAll(long account) {
    return children.findAll(account);
  }

  public Child add(long account, ChildRequest request) {
    String nickname = checkedNickname(request);
    try {
      return new Child(
          children.add(account, nickname, request.animal()), nickname, request.animal());
    } catch (DuplicateKeyException e) {
      throw new AnimalTakenException();
    }
  }

  public Child change(long account, long id, ChildRequest request) {
    var child = new Child(id, checkedNickname(request), request.animal());
    requireOwn(account, id);
    try {
      children.change(account, child);
    } catch (DuplicateKeyException e) {
      throw new AnimalTakenException();
    }
    return child;
  }

  public void remove(long account, long id) {
    requireOwn(account, id);
    children.remove(account, id);
  }

  public List<LessonResult> findResults(long account, long id) {
    requireOwn(account, id);
    return children.findResults(account, id);
  }

  /** Can be sent many times: the best stars win. */
  public void addResults(long account, long id, List<LessonResult> results) {
    if (!results.stream().allMatch(ChildService::isValid)) {
      throw new InvalidChildException("A result is not valid");
    }
    requireOwn(account, id);
    results.forEach(result -> children.keepBest(account, id, result));
  }

  public void removeResults(long account, long id) {
    requireOwn(account, id);
    children.removeResults(account, id);
  }

  private void requireOwn(long account, long id) {
    if (!children.lock(account, id)) throw new ChildNotFoundException();
  }

  private static String checkedNickname(ChildRequest request) {
    String nickname = request.nickname() == null ? "" : request.nickname().strip();
    if (!NICKNAME.matcher(nickname).matches()) {
      throw new InvalidChildException("The nickname must be 1-20 characters");
    }
    if (request.animal() == null || !ANIMALS.contains(request.animal())) {
      throw new InvalidChildException("There is no such animal");
    }
    return nickname;
  }

  private static boolean isValid(LessonResult result) {
    return result != null
        && result.track() != null
        && TRACK.matcher(result.track()).matches()
        && result.lessonId() != null
        && LESSON.matcher(result.lessonId()).matches()
        && result.stars() >= 1
        && result.stars() <= 3
        && result.finishedOn() != null;
  }
}
