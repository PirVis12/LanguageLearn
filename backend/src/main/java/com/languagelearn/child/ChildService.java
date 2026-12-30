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
  public List<Child> findAll(String username) {
    return children.findAll(username);
  }

  public Child add(String username, ChildRequest request) {
    String nickname = checkedNickname(request);
    try {
      return new Child(
          children.add(username, nickname, request.animal()), nickname, request.animal());
    } catch (DuplicateKeyException e) {
      throw new AnimalTakenException();
    }
  }

  public Child change(String username, long id, ChildRequest request) {
    var child = new Child(id, checkedNickname(request), request.animal());
    requireOwn(username, id);
    try {
      children.change(username, child);
    } catch (DuplicateKeyException e) {
      throw new AnimalTakenException();
    }
    return child;
  }

  public void remove(String username, long id) {
    requireOwn(username, id);
    children.remove(username, id);
  }

  public List<LessonResult> findResults(String username, long id) {
    requireOwn(username, id);
    return children.findResults(username, id);
  }

  /** Can be sent many times: the best stars win. */
  public void addResults(String username, long id, List<LessonResult> results) {
    if (!results.stream().allMatch(ChildService::isValid)) {
      throw new InvalidChildException("A result is not valid");
    }
    requireOwn(username, id);
    results.forEach(result -> children.keepBest(username, id, result));
  }

  public void removeResults(String username, long id) {
    requireOwn(username, id);
    children.removeResults(username, id);
  }

  private void requireOwn(String username, long id) {
    if (!children.lock(username, id)) throw new ChildNotFoundException();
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
