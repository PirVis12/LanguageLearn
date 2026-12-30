package com.languagelearn.account;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.cookie;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.languagelearn.TestcontainersConfiguration;
import com.languagelearn.content.TestContent;
import jakarta.servlet.http.Cookie;
import java.io.IOException;
import java.nio.file.Path;
import java.util.stream.Stream;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.api.io.TempDir;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

/**
 * Through the real security filters and a real MySQL, with the cookies a browser would send. It
 * needs a real server, because the settings for the cookie are not used without one.
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@ExtendWith(OutputCaptureExtension.class)
class AccountApiTest {
  private static final String PASSWORD = "correct horse battery";

  @TempDir static Path dir;

  @Autowired MockMvc mvc;
  @Autowired JdbcTemplate jdbc;
  @Autowired LoginThrottle throttle;

  @DynamicPropertySource
  static void properties(DynamicPropertyRegistry registry) {
    registry.add("content.dir", () -> dir.toString());
  }

  @BeforeAll
  static void createContent() throws IOException {
    new TestContent(dir).theme("one", "two", "three").approve("one", "two", "three");
  }

  @BeforeEach
  void startEmpty() {
    jdbc.update("delete from SPRING_SESSION");
    jdbc.update("delete from account");
    throttle.succeeded("parent");
    throttle.succeeded("nobody");
  }

  @Test
  void anAdultCreatesAnAccountLogsInAndLogsOut() throws Exception {
    create("parent", PASSWORD)
        .andExpect(status().isCreated())
        .andExpect(jsonPath("$.username").value("parent"));
    Cookie session = sessionOf(logIn("parent", PASSWORD).andExpect(status().isNoContent()));

    mvc.perform(get("/api/account").cookie(session))
        .andExpect(jsonPath("$.username").value("parent"));
    mvc.perform(post("/api/logout").with(csrf()).cookie(session)).andExpect(status().isNoContent());
    mvc.perform(get("/api/account").cookie(session))
        .andExpect(jsonPath("$.username").value(nullValue()));
  }

  @Test
  void theUsernameIsTheSameInCapitalsAndWithSpacesAround() throws Exception {
    create(" Parent ", PASSWORD).andExpect(jsonPath("$.username").value("parent"));

    create("PARENT", PASSWORD).andExpect(status().isConflict());
    logIn("PaRent ", PASSWORD).andExpect(status().isNoContent());
  }

  @Test
  void aWrongUsernameAndAWrongPasswordGiveTheSameAnswer() throws Exception {
    create("parent", PASSWORD);

    String wrongPassword = bodyOf(logIn("parent", "wrong").andExpect(status().isUnauthorized()));
    String wrongUsername = bodyOf(logIn("nobody", PASSWORD).andExpect(status().isUnauthorized()));

    assertThat(wrongPassword).isEqualTo(wrongUsername).contains("Wrong username or password");
  }

  @ParameterizedTest
  @CsvSource({
    "ab, correct horse battery",
    "has space, correct horse battery",
    "<script>, correct horse battery",
    "parent, elevenchars"
  })
  void aUsernameOrPasswordThatDoesNotFollowTheRulesIsRefused(String username, String password)
      throws Exception {
    create(username, password).andExpect(status().isBadRequest());

    assertThat(accounts()).isZero();
  }

  @Test
  void aPasswordThatBcryptWouldCutIsRefused() throws Exception {
    // 37 characters, but 74 bytes. Bcrypt reads only 72.
    create("parent", "å".repeat(37)).andExpect(status().isBadRequest());
    create("parent", "å".repeat(36)).andExpect(status().isCreated());
  }

  @Test
  void aMissingUsernameOrPasswordIsRefused() throws Exception {
    mvc.perform(
            post("/api/account").with(csrf()).contentType(MediaType.APPLICATION_JSON).content("{}"))
        .andExpect(status().isBadRequest());
    mvc.perform(post("/api/login").with(csrf())).andExpect(status().isUnauthorized());
  }

  @Test
  void aVeryLongPasswordIsOnlyWrong() throws Exception {
    create("parent", PASSWORD);

    logIn("parent", "x".repeat(500)).andExpect(status().isUnauthorized());
  }

  @Test
  void thePasswordIsStoredOnlyAsASlowHash() throws Exception {
    create("parent", PASSWORD);
    create("other", PASSWORD);

    var hashes = jdbc.queryForList("select password_hash from account", String.class);
    // The number is how slow it is. The same password gives different hashes, because of the salt.
    assertThat(hashes).hasSize(2).doesNotHaveDuplicates();
    assertThat(hashes).allMatch(hash -> hash.matches("\\{bcrypt}\\$2a\\$1\\d\\$.{53}"));
  }

  @Test
  void passwordsAreNotLogged(CapturedOutput output) throws Exception {
    create("parent", PASSWORD);
    logIn("parent", "a wrong password");
    logIn("parent", PASSWORD);
    create("parent", "short-pass");

    assertThat(output).doesNotContain(PASSWORD, "a wrong password", "short-pass");
    assertThat(new CreateAccountRequest("parent", PASSWORD).toString()).doesNotContain(PASSWORD);
  }

  @Test
  void theCookieIsHiddenFromScriptsAndOtherSites() throws Exception {
    create("parent", PASSWORD);

    logIn("parent", PASSWORD)
        .andExpect(cookie().httpOnly("SESSION", true))
        .andExpect(cookie().secure("SESSION", false))
        .andExpect(cookie().attribute("SESSION", "SameSite", "Strict"));
    mvc.perform(
            post("/api/login")
                .secure(true)
                .with(csrf())
                .param("username", "parent")
                .param("password", PASSWORD))
        .andExpect(cookie().secure("SESSION", true));
  }

  @Test
  void theCookieGetsANewValueAtLogin() throws Exception {
    create("parent", PASSWORD);
    Cookie first = sessionOf(logIn("parent", PASSWORD));

    Cookie second =
        sessionOf(
            mvc.perform(
                post("/api/login")
                    .with(csrf())
                    .cookie(first)
                    .param("username", "parent")
                    .param("password", PASSWORD)));

    assertThat(second.getValue()).isNotEqualTo(first.getValue());
    mvc.perform(get("/api/account").cookie(first))
        .andExpect(jsonPath("$.username").value(nullValue()));
  }

  @Test
  void theSessionIsInTheDatabaseForThirtyDays() throws Exception {
    create("parent", PASSWORD);
    logIn("parent", PASSWORD);

    assertThat(jdbc.queryForMap("select PRINCIPAL_NAME, MAX_INACTIVE_INTERVAL from SPRING_SESSION"))
        .containsEntry("PRINCIPAL_NAME", "parent")
        .containsEntry("MAX_INACTIVE_INTERVAL", 30 * 24 * 60 * 60);
  }

  @Test
  void changesNeedATokenThatOtherSitesCannotRead() throws Exception {
    create("parent", PASSWORD);
    Cookie session = sessionOf(logIn("parent", PASSWORD));

    for (String path : new String[] {"/api/account", "/api/login", "/api/logout"}) {
      mvc.perform(post(path).cookie(session)).andExpect(status().isForbidden());
      mvc.perform(post(path).cookie(session).header("X-XSRF-TOKEN", "wrong"))
          .andExpect(status().isForbidden());
    }
    mvc.perform(get("/api/account").cookie(session))
        .andExpect(jsonPath("$.username").value("parent"));
  }

  @Test
  void repeatedWrongPasswordsHaveToWaitAlsoWithTheRightOne() throws Exception {
    create("parent", PASSWORD);
    for (String username : new String[] {"parent", "nobody"}) {
      for (int i = 0; i < 5; i++) {
        logIn(username, "wrong").andExpect(status().isUnauthorized());
      }
      logIn(username, PASSWORD)
          .andExpect(status().isTooManyRequests())
          .andExpect(header().exists("Retry-After"));
    }
  }

  @Test
  void aNewAccountCanLogInAlsoAfterManyAttemptsBeforeItExisted() throws Exception {
    for (int i = 0; i < 6; i++) logIn("parent", PASSWORD);
    create("parent", PASSWORD).andExpect(status().isCreated());

    logIn("parent", PASSWORD).andExpect(status().isNoContent());
  }

  @Test
  void aFailureInTheDatabaseIsNotCalledAWrongPassword() throws Exception {
    jdbc.execute("rename table account to account_away");
    try {
      String body = bodyOf(logIn("parent", PASSWORD).andExpect(status().isInternalServerError()));
      assertThat(body).contains("Something went wrong").doesNotContain("account_away", "SQL");
    } finally {
      jdbc.execute("rename table account_away to account");
    }
  }

  @Test
  void anotherWayToWriteTheUsernameDoesNotGiveMoreAttempts() throws Exception {
    create("parent", PASSWORD);
    // A no-break space, which becomes an ordinary one. MySQL ignores spaces at the end.
    String[] spellings = {"parent", "parent\u00a0", "\u00a0Parent", "ｐarent", "parent\u202f "};
    for (String username : spellings) logIn(username, "wrong").andExpect(status().isUnauthorized());

    for (String username : spellings) {
      logIn(username, PASSWORD).andExpect(status().isTooManyRequests());
    }
  }

  @Test
  void everythingNeedsLoginUnlessItIsPublic() throws Exception {
    for (String path :
        new String[] {
          "/api/themes",
          "/api/lessons/food-1",
          "/api/credits",
          "/api/account",
          "/media/pictures/one.jpg"
        }) {
      mvc.perform(get(path)).andExpect(status().isOk()).andExpect(cookie().doesNotExist("SESSION"));
    }
    for (String path : new String[] {"/api/something-new", "/api/lessons", "/login", "/logout"}) {
      mvc.perform(get(path))
          .andExpect(status().isUnauthorized())
          .andExpect(cookie().doesNotExist("SESSION"));
    }
    mvc.perform(post("/api/themes").with(csrf())).andExpect(status().isUnauthorized());
  }

  /** What the page does. Spring's own csrf() would replace the part that is tested here. */
  private RequestPostProcessor csrf() throws Exception {
    Cookie token =
        mvc.perform(get("/api/account")).andReturn().getResponse().getCookie("XSRF-TOKEN");
    assertThat(token).isNotNull();
    return request -> {
      var cookies = request.getCookies() == null ? new Cookie[0] : request.getCookies();
      request.setCookies(
          Stream.concat(Stream.of(cookies), Stream.of(token)).toArray(Cookie[]::new));
      request.addHeader("X-XSRF-TOKEN", token.getValue());
      return request;
    };
  }

  private ResultActions create(String username, String password) throws Exception {
    return mvc.perform(
        post("/api/account")
            .with(csrf())
            .contentType(MediaType.APPLICATION_JSON)
            .content(json(username, password)));
  }

  private ResultActions logIn(String username, String password) throws Exception {
    return mvc.perform(
        post("/api/login").with(csrf()).param("username", username).param("password", password));
  }

  private static String json(String username, String password) {
    return "{\"username\": \"%s\", \"password\": \"%s\"}".formatted(username, password);
  }

  private static String bodyOf(ResultActions result) throws Exception {
    return result.andReturn().getResponse().getContentAsString();
  }

  private static Cookie sessionOf(ResultActions result) {
    Cookie session = result.andReturn().getResponse().getCookie("SESSION");
    assertThat(session).isNotNull();
    return session;
  }

  private int accounts() {
    return jdbc.queryForObject("select count(*) from account", Integer.class);
  }
}
