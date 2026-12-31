package com.languagelearn.classroom;

import com.languagelearn.child.ChildNotFoundException;
import com.languagelearn.child.ChildRepository;
import com.languagelearn.throttle.AttemptThrottle;
import com.languagelearn.throttle.TooManyAttemptsException;
import java.security.SecureRandom;
import java.time.Duration;
import java.util.List;
import java.util.Locale;
import java.util.function.Supplier;
import java.util.regex.Pattern;
import java.util.stream.Collectors;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class ClassroomService {
  /** The same as in frontend/src/features/classroom/ClassroomsPage.tsx. */
  static final int MAX_CLASSROOMS = 10;

  /** Anything that can be shown on one line. */
  private static final Pattern NAME = Pattern.compile("\\P{Cc}{1,40}");

  /** Without those that look alike: 0 and O, and 1, I and L. */
  private static final String CODE_LETTERS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

  private static final int CODE_LENGTH = 8;

  private final SecureRandom random = new SecureRandom();
  private final ClassroomRepository classrooms;
  private final ChildRepository children;
  private final AttemptThrottle throttle;

  public ClassroomService(
      ClassroomRepository classrooms, ChildRepository children, AttemptThrottle throttle) {
    this.classrooms = classrooms;
    this.children = children;
    this.throttle = throttle;
  }

  @Transactional(readOnly = true)
  public List<Classroom> findAll(long teacher) {
    return classrooms.findAll(teacher).stream()
        .map(room ->
            new Classroom(
                room.id(), room.name(), room.code(), classrooms.findPupils(teacher, room.id())))
        .toList();
  }

  @Transactional(readOnly = true)
  public List<PupilResult> findResults(long teacher, long classroom) {
    require(classrooms.isOwn(teacher, classroom));
    return classrooms.findResults(teacher, classroom);
  }

  /** For the list of everything that is stored. The pupils are counted, but belong to others. */
  @Transactional(readOnly = true)
  public List<ClassroomData> findData(long teacher) {
    return classrooms.findAll(teacher).stream()
        .map(room ->
            new ClassroomData(
                room.name(),
                room.code(),
                room.created(),
                classrooms.findPupils(teacher, room.id()).size()))
        .toList();
  }

  public Classroom add(long teacher, ClassroomRequest request) {
    String name = checkedName(request);
    if (classrooms.countForUpdate(teacher) >= MAX_CLASSROOMS) {
      throw new ClassroomConflictException("There are too many classrooms");
    }
    String code = newCode();
    return new Classroom(classrooms.add(teacher, name, code), name, code, List.of());
  }

  public void rename(long teacher, long classroom, ClassroomRequest request) {
    String name = checkedName(request);
    require(classrooms.rename(teacher, classroom, name));
  }

  /** The old code stops working at once. Those who have joined stay. */
  public CodeRequest changeCode(long teacher, long classroom) {
    String code = newCode();
    require(classrooms.changeCode(teacher, classroom, code));
    return new CodeRequest(code);
  }

  public void remove(long teacher, long classroom) {
    require(classrooms.remove(teacher, classroom));
  }

  public void accept(long teacher, long classroom, long child) {
    require(classrooms.accept(teacher, classroom, child));
  }

  public void removePupil(long teacher, long classroom, long child) {
    require(classrooms.removePupil(teacher, classroom, child));
  }

  public Invitation find(long parent, CodeRequest request) {
    return withCode(
        parent,
        () ->
            classrooms
                .findByCode(normalize(request.code()))
                .orElseThrow(ClassroomNotFoundException::new));
  }

  /** The teacher sees the child after this, but has to accept before anything more is shown. */
  public void ask(long parent, long child, CodeRequest request) {
    requireOwn(parent, child);
    withCode(
        parent,
        () -> {
          try {
            require(classrooms.ask(parent, child, normalize(request.code())));
          } catch (DuplicateKeyException e) {
            throw new ClassroomConflictException("The child is in a classroom already");
          }
          return null;
        });
  }

  public void leave(long parent, long child) {
    requireOwn(parent, child);
    classrooms.leave(parent, child);
  }

  @Transactional(readOnly = true)
  public List<Membership> findMemberships(long parent) {
    return classrooms.findMemberships(parent);
  }

  /**
   * Wrong codes have to wait like wrong passwords. A right one does not make the wrong ones
   * forgotten, because a teacher always knows one code that is right.
   */
  private <T> T withCode(long account, Supplier<T> action) {
    // Has a colon, so it cannot be a username.
    String key = "code:" + account;
    Duration wait = throttle.tryAttempt(key);
    if (wait.isPositive()) throw new TooManyAttemptsException(wait);
    try {
      T result = action.get();
      throttle.takeBack(key);
      return result;
    } catch (ClassroomConflictException e) {
      throttle.takeBack(key);
      throw e;
    }
  }

  private void requireOwn(long parent, long child) {
    if (!children.lock(parent, child)) throw new ChildNotFoundException();
  }

  private static void require(boolean found) {
    if (!found) throw new ClassroomNotFoundException();
  }

  private String newCode() {
    return random
        .ints(CODE_LENGTH, 0, CODE_LETTERS.length())
        .mapToObj(i -> String.valueOf(CODE_LETTERS.charAt(i)))
        .collect(Collectors.joining());
  }

  /** Shown with a line in the middle, and typed in any way. */
  private static String normalize(String code) {
    String plain = code == null ? "" : code.replaceAll("[\\s-]", "").toUpperCase(Locale.ROOT);
    // The column has only such letters, and MySQL cannot compare it with others.
    if (!plain.matches("[A-Z0-9]{" + CODE_LENGTH + "}")) return "";
    return plain;
  }

  private static String checkedName(ClassroomRequest request) {
    String name = request.name() == null ? "" : request.name().strip();
    if (!NAME.matcher(name).matches()) {
      throw new InvalidClassroomException("The name must be 1-40 characters");
    }
    return name;
  }
}
