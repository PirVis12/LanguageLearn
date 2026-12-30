package com.languagelearn.account;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.security.Principal;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.context.SecurityContextImpl;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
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
  public AccountData data(@AuthenticationPrincipal AccountUser account) {
    return control.findEverything(account);
  }

  @PutMapping("/password")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  public void changePassword(
      @AuthenticationPrincipal AccountUser account,
      @RequestBody PasswordRequest passwords,
      HttpServletRequest request,
      HttpServletResponse response) {
    control.changePassword(account, passwords);
    // A new session, and not only a new id for this one. A request that started earlier could write
    // the old id back, and then an old copy of the cookie would work again.
    request.getSession().invalidate();
    // By id, because the username can belong to somebody else a moment after an account is deleted.
    AccountUser user = service.findUser(account.getAccountId());
    var login =
        UsernamePasswordAuthenticationToken.authenticated(user, null, user.getAuthorities());
    login.eraseCredentials();
    var context = new SecurityContextImpl(login);
    SecurityContextHolder.setContext(context);
    new HttpSessionSecurityContextRepository().saveContext(context, request, response);
  }

  /** Not DELETE, because it needs the password, and a DELETE request should not have a body. */
  @PostMapping("/delete")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  public void delete(
      @AuthenticationPrincipal AccountUser account,
      @RequestBody PasswordRequest passwords,
      HttpServletRequest request) {
    control.delete(account, passwords);
    request.getSession().invalidate();
    SecurityContextHolder.clearContext();
  }
}
