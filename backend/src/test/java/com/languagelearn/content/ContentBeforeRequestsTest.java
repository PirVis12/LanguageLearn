package com.languagelearn.content;

import static org.assertj.core.api.Assertions.assertThat;

import com.languagelearn.TestcontainersConfiguration;
import com.languagelearn.lesson.ThemeRepository;
import java.io.IOException;
import java.nio.file.Path;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.web.server.context.WebServerInitializedEvent;
import org.springframework.context.annotation.Import;
import org.springframework.context.event.EventListener;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

/**
 * The database is kept between starts, and can hold unapproved words from development. They must be
 * replaced before the first request is answered.
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Import(TestcontainersConfiguration.class)
class ContentBeforeRequestsTest {
  @TempDir static Path dir;

  @Autowired AtServerStart atServerStart;

  @DynamicPropertySource
  static void properties(DynamicPropertyRegistry registry) {
    registry.add("content.dir", () -> dir.toString());
  }

  @BeforeAll
  static void createContent() throws IOException {
    new TestContent(dir).theme("one", "two", "three").approve("one", "two", "three");
  }

  @Test
  void theContentIsImportedBeforeTheServerStarts() {
    assertThat(atServerStart.themes).isEqualTo(1);
  }

  @TestConfiguration
  static class AtServerStart {
    @Autowired ThemeRepository repository;
    long themes = -1;

    @EventListener
    void started(WebServerInitializedEvent event) {
      themes = repository.count();
    }
  }
}
