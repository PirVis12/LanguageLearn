package com.languagelearn.lesson;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface WordRepository extends JpaRepository<Word, String> {
  @Query(
      """
      select word from Word word
      where word.picture.licence <> :licence
      order by word.lesson.theme.position, word.lesson.position, word.position
      """)
  List<Word> findAllWithoutLicence(String licence);
}
