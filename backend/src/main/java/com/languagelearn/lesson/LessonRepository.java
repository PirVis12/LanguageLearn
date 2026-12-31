package com.languagelearn.lesson;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface LessonRepository extends JpaRepository<Lesson, String> {
  @EntityGraph(attributePaths = "words")
  Optional<Lesson> findWithWordsById(String id);

  /** Those before it along the road on the map, which goes through all the themes. */
  @Query(
      """
      select earlier from Lesson earlier, Lesson current
      where current.id = :id
        and (earlier.theme.position < current.theme.position
          or (earlier.theme = current.theme and earlier.position < current.position))
      order by earlier.theme.position, earlier.position
      """)
  List<Lesson> findAllBefore(String id);
}
