package com.languagelearn.account;

import com.languagelearn.throttle.TooManyAttemptsException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ProblemDetail;
import org.springframework.security.authentication.AuthenticationServiceException;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.CsrfConfigurer;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.crypto.factory.PasswordEncoderFactories;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.AnonymousAuthenticationFilter;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;
import org.springframework.security.web.authentication.logout.HttpStatusReturningLogoutSuccessHandler;
import org.springframework.security.web.header.writers.ReferrerPolicyHeaderWriter.ReferrerPolicy;
import org.springframework.security.web.savedrequest.NullRequestCache;
import tools.jackson.databind.json.JsonMapper;

@Configuration
public class SecurityConfig {
  private static final Logger log = LoggerFactory.getLogger(SecurityConfig.class);

  private final JsonMapper json;
  private final StoredAccounts accounts;

  public SecurityConfig(JsonMapper json, StoredAccounts accounts) {
    this.json = json;
    this.accounts = accounts;
  }

  @Bean
  SecurityFilterChain security(HttpSecurity http) throws Exception {
    return http.authorizeHttpRequests(requests ->
            requests
                // Everything that works without an account. All else needs login.
                .requestMatchers(
                    HttpMethod.GET,
                    "/api/themes",
                    "/api/lessons/*",
                    "/api/credits",
                    "/api/account",
                    "/media/pictures/*",
                    "/error")
                .permitAll()
                .requestMatchers(HttpMethod.POST, "/api/account")
                .permitAll()
                .anyRequest()
                .authenticated())
        .formLogin(login ->
            login
                .loginProcessingUrl("/api/login")
                .successHandler((request, response, user) -> response.setStatus(204))
                .failureHandler(this::loginFailed))
        .logout(logout ->
            logout
                .logoutUrl("/api/logout")
                .logoutSuccessHandler(
                    new HttpStatusReturningLogoutSuccessHandler(HttpStatus.NO_CONTENT)))
        // Before the filter that treats those without a login as visitors.
        .addFilterBefore(new LoginCheck(accounts), AnonymousAuthenticationFilter.class)
        // For answers from the API. The page itself gets its headers in frontend/vite.config.ts.
        .headers(headers ->
            headers
                .contentSecurityPolicy(
                    policy -> policy.policyDirectives("default-src 'none'; frame-ancestors 'none'"))
                .referrerPolicy(policy -> policy.policy(ReferrerPolicy.NO_REFERRER)))
        // The page reads the token from a cookie and sends it in a header. Other sites cannot.
        .csrf(CsrfConfigurer::spa)
        // Otherwise a visitor without an account gets a session.
        .requestCache(cache -> cache.requestCache(new NullRequestCache()))
        .exceptionHandling(errors ->
            errors.authenticationEntryPoint(new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED)))
        .build();
  }

  /** Bcrypt with a salt. The name of the method is stored too, so it can be replaced later. */
  @Bean
  static PasswordEncoder passwordEncoder() {
    return PasswordEncoderFactories.createDelegatingPasswordEncoder();
  }

  /** The same answer whether the username or the password is wrong. */
  private void loginFailed(
      HttpServletRequest request, HttpServletResponse response, AuthenticationException e)
      throws IOException {
    var problem =
        ProblemDetail.forStatusAndDetail(HttpStatus.UNAUTHORIZED, "Wrong username or password");
    if (e instanceof AuthenticationServiceException) {
      // The database failed, so nobody knows whether the password is right.
      log.error("Could not check a login", e);
      problem =
          ProblemDetail.forStatusAndDetail(
              HttpStatus.INTERNAL_SERVER_ERROR, "Something went wrong");
    } else if (e instanceof TooManyAttemptsException tooMany) {
      problem = ProblemDetail.forStatusAndDetail(HttpStatus.TOO_MANY_REQUESTS, "Too many attempts");
      response.setHeader(HttpHeaders.RETRY_AFTER, String.valueOf(tooMany.seconds()));
    }
    response.setStatus(problem.getStatus());
    response.setContentType(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
    json.writeValue(response.getOutputStream(), problem);
  }
}
