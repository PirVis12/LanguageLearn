package com.languagelearn.account;

import jakarta.servlet.http.HttpServletRequest;
import java.security.Principal;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Logging in and out is handled by Spring Security, see SecurityConfig. */
@RestController
@RequestMapping("/api/account")
public class AccountController {
  private final AccountService service;
  private final AccountControl control;

  public AccountController(AccountService service, AccountControl control) {
    this.service = service;
    this.control = control;
  }

  @GetMapping
  public AccountResponse account(Principal principal) {
    return new AccountResponse(principal == null ? null : principal.getName());
  }

  @PostMapping
  @ResponseStatus(HttpStatus.CREATED)
  public AccountResponse create(@RequestBody CreateAccountRequest request) {
    return service.create(request);
  }

  @GetMapping("/data")
  public AccountData data(Principal account) {
    return control.findEverything(account.getName());
  }

  @PutMapping("/password")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  public void changePassword(
      Principal account, @RequestBody PasswordRequest passwords, HttpServletRequest request) {
    control.changePassword(account.getName(), passwords, request.getSession().getId());
    // As at login. An old copy of the cookie does not work either.
    request.changeSessionId();
  }

  /** Not DELETE, because it needs the password, and a DELETE request should not have a body. */
  @PostMapping("/delete")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  public void delete(
      Principal account, @RequestBody PasswordRequest passwords, HttpServletRequest request) {
    control.delete(account.getName(), passwords);
    request.getSession().invalidate();
    SecurityContextHolder.clearContext();
  }
}
