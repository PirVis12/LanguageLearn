package com.languagelearn.account;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.cookie;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import com.languagelearn.TestcontainersConfiguration;
import com.languagelearn.content.TestContent;
import com.languagelearn.throttle.AttemptThrottle;
import jakarta.servlet.http.Cookie;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Path;
import java.time.Instant;
import java.util.Base64;
import java.util.List;
import java.util.function.Supplier;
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
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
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
  private static final String NEW_PASSWORD = "another long password";

  @TempDir static Path dir;

  @Autowired MockMvc mvc;
  @Autowired JdbcTemplate jdbc;
  @Autowired AttemptThrottle throttle;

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

  @Test
  void anAdultSeesEverythingThatIsStoredButNotThePassword() throws Exception {
    Cookie session = accountWithChild("parent", "Sunny");
    accountWithChild("other", "Leaf");

    String data =
        bodyOf(
            mvc.perform(get("/api/account/data").cookie(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.username").value("parent"))
                .andExpect(jsonPath("$.createdAt").isNotEmpty())
                .andExpect(jsonPath("$.logins.length()").value(1))
                .andExpect(jsonPath("$.logins[0].lastUsed").isNotEmpty())
                .andExpect(jsonPath("$.children.length()").value(1))
                .andExpect(jsonPath("$.children[0].nickname").value("Sunny"))
                .andExpect(jsonPath("$.children[0].animal").value("owl"))
                .andExpect(jsonPath("$.children[0].results[0].lessonId").value("food-1"))
                .andExpect(jsonPath("$.children[0].results[0].stars").value(2)));

    // Also when the computer is not in the time zone of the database.
    assertThat(Instant.parse(JsonPath.read(data, "$.createdAt")))
        .isBetween(Instant.now().minusSeconds(60), Instant.now().plusSeconds(1));
    assertThat(data).doesNotContain("bcrypt", session.getValue(), "Leaf");
  }

  @Test
  void aNewPasswordLogsOutEverywhereElse() throws Exception {
    create("parent", PASSWORD);
    create("other", PASSWORD);
    Cookie here = sessionOf(logIn("parent", PASSWORD));
    Cookie elsewhere = sessionOf(logIn("parent", PASSWORD));
    Cookie other = sessionOf(logIn("other", PASSWORD));

    Cookie renewed =
        sessionOf(changePassword(here, PASSWORD, NEW_PASSWORD).andExpect(status().isNoContent()));

    assertThat(userOf(renewed)).isEqualTo("parent");
    assertThat(userOf(here)).isNull();
    assertThat(userOf(elsewhere)).isNull();
    assertThat(userOf(other)).isEqualTo("other");
    logIn("parent", PASSWORD).andExpect(status().isUnauthorized());
    logIn("parent", NEW_PASSWORD).andExpect(status().isNoContent());
    logIn("other", PASSWORD).andExpect(status().isNoContent());
  }

  @Test
  void aNewPasswordNeedsTheOldOneAndFollowsTheRules() throws Exception {
    create("parent", PASSWORD);
    Cookie session = sessionOf(logIn("parent", PASSWORD));

    changePassword(session, "wrong", NEW_PASSWORD).andExpect(status().isUnprocessableContent());
    changePassword(session, PASSWORD, "too short").andExpect(status().isBadRequest());
    mvc.perform(
            put("/api/account/password")
                .with(csrf(session))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{}"))
        .andExpect(status().isBadRequest());

    assertThat(userOf(session)).isEqualTo("parent");
    logIn("parent", PASSWORD).andExpect(status().isNoContent());
  }

  @Test
  void aDeletedAccountIsGoneFromTheDatabase() throws Exception {
    Cookie session = accountWithChild("parent", "Sunny");
    Cookie elsewhere = sessionOf(logIn("parent", PASSWORD));
    Cookie other = accountWithChild("other", "Leaf");

    delete(session, "wrong").andExpect(status().isUnprocessableContent());
    assertThat(accounts()).isEqualTo(2);
    delete(session, PASSWORD).andExpect(status().isNoContent());

    for (String table :
        new String[] {
          "account", "child", "lesson_result", "SPRING_SESSION", "SPRING_SESSION_ATTRIBUTES"
        }) {
      assertThat(jdbc.queryForObject("select count(*) from " + table, Integer.class))
          .as(table)
          .isOne();
    }
    assertThat(jdbc.queryForList("select nickname from child", String.class))
        .containsExactly("Leaf");
    assertThat(jdbc.queryForList("select PRINCIPAL_NAME from SPRING_SESSION", String.class))
        .containsExactly("other");
    assertThat(userOf(other)).isEqualTo("other");

    // Somebody else takes the username. The old logins must not work for them.
    create("parent", NEW_PASSWORD).andExpect(status().isCreated());
    assertThat(userOf(session)).isNull();
    assertThat(userOf(elsewhere)).isNull();
  }

  /**
   * Spring Session finds the logins of an account by a name that a request which started earlier
   * can write back, and a login can finish just after the others were removed. Neither may give
   * access.
   */
  @Test
  void aLoginThatWasNotRemovedDoesNotWorkAfterwards() throws Exception {
    create("parent", PASSWORD);
    Cookie here = sessionOf(logIn("parent", PASSWORD));
    Cookie missed = sessionOf(logIn("parent", PASSWORD));
    hideFromSearch(missed);
    changePassword(here, PASSWORD, NEW_PASSWORD).andExpect(status().isNoContent());

    mvc.perform(get("/api/children").cookie(missed)).andExpect(status().isUnauthorized());
    assertThat(userOf(missed)).isNull();

    Cookie last = sessionOf(logIn("parent", NEW_PASSWORD));
    Cookie missedAgain = sessionOf(logIn("parent", NEW_PASSWORD));
    hideFromSearch(missedAgain);
    delete(last, NEW_PASSWORD).andExpect(status().isNoContent());
    create("parent", NEW_PASSWORD).andExpect(status().isCreated());

    mvc.perform(get("/api/children").cookie(missedAgain)).andExpect(status().isUnauthorized());
    assertThat(userOf(missedAgain)).isNull();
  }

  /** Otherwise a request that started before the change could give the old cookie access again. */
  @Test
  void aNewPasswordGivesANewSessionAndNotOnlyANewId() throws Exception {
    create("parent", PASSWORD);
    Cookie session = sessionOf(logIn("parent", PASSWORD));
    String before = jdbc.queryForObject("select PRIMARY_ID from SPRING_SESSION", String.class);

    changePassword(session, PASSWORD, NEW_PASSWORD).andExpect(status().isNoContent());

    assertThat(jdbc.queryForList("select PRIMARY_ID from SPRING_SESSION", String.class))
        .hasSize(1)
        .doesNotContain(before);
  }

  /** The password would otherwise be checked for another account than the one that is changed. */
  @Test
  void aUsernameIsTheSameHoweverManyTimesItIsNormalized() {
    String once = AccountService.normalize("J\u030Cones");

    assertThat(AccountService.normalize(once)).isEqualTo(once);
  }

  private void hideFromSearch(Cookie session) {
    String id = new String(Base64.getDecoder().decode(session.getValue()), StandardCharsets.UTF_8);
    assertThat(
            jdbc.update("update SPRING_SESSION set PRINCIPAL_NAME = 'z' where SESSION_ID = ?", id))
        .isOne();
  }

  @Test
  void guessingThePasswordOfALoggedInAccountHasToWaitToo() throws Exception {
    create("parent", PASSWORD);
    Cookie session = sessionOf(logIn("parent", PASSWORD));
    for (int i = 0; i < 3; i++) delete(session, "wrong");
    for (int i = 0; i < 2; i++) changePassword(session, "wrong", NEW_PASSWORD);

    delete(session, PASSWORD)
        .andExpect(status().isTooManyRequests())
        .andExpect(header().exists("Retry-After"));
    changePassword(session, PASSWORD, NEW_PASSWORD).andExpect(status().isTooManyRequests());
    assertThat(accounts()).isOne();
  }

  @Test
  void theAccountCannotBeReadOrChangedWithoutLoginOrToken() throws Exception {
    create("parent", PASSWORD);
    Cookie session = sessionOf(logIn("parent", PASSWORD));
    String passwords = passwords(PASSWORD, NEW_PASSWORD);

    mvc.perform(get("/api/account/data")).andExpect(status().isUnauthorized());
    for (var request :
        List.of(
            (Supplier<MockHttpServletRequestBuilder>) () -> put("/api/account/password"),
            () -> post("/api/account/delete"))) {
      mvc.perform(
              request.get().with(csrf()).contentType(MediaType.APPLICATION_JSON).content(passwords))
          .andExpect(status().isUnauthorized());
      mvc.perform(
              request
                  .get()
                  .cookie(session)
                  .contentType(MediaType.APPLICATION_JSON)
                  .content(passwords))
          .andExpect(status().isForbidden());
    }
    assertThat(userOf(session)).isEqualTo("parent");
  }

  private Cookie accountWithChild(String username, String nickname) throws Exception {
    create(username, PASSWORD);
    jdbc.update(
        "insert into child (account_id, nickname, animal)"
            + " select id, ?, 'owl' from account where username = ?",
        nickname,
        username);
    jdbc.update(
        "insert into lesson_result select id, 'read', 'food-1', 2, '2026-01-02' from child"
            + " where nickname = ?",
        nickname);
    return sessionOf(logIn(username, PASSWORD));
  }

  private String userOf(Cookie session) throws Exception {
    return JsonPath.read(bodyOf(mvc.perform(get("/api/account").cookie(session))), "$.username");
  }

  private ResultActions changePassword(Cookie session, String old, String next) throws Exception {
    return mvc.perform(
        put("/api/account/password")
            .with(csrf(session))
            .contentType(MediaType.APPLICATION_JSON)
            .content(passwords(old, next)));
  }

  private ResultActions delete(Cookie session, String password) throws Exception {
    return mvc.perform(
        post("/api/account/delete")
            .with(csrf(session))
            .contentType(MediaType.APPLICATION_JSON)
            .content(passwords(password, "")));
  }

  private static String passwords(String password, String next) {
    return "{\"password\": \"%s\", \"newPassword\": \"%s\"}".formatted(password, next);
  }

  /** The token together with the cookie of a login. */
  private RequestPostProcessor csrf(Cookie session) throws Exception {
    RequestPostProcessor token = csrf();
    return request -> {
      request.setCookies(session);
      return token.postProcessRequest(request);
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
