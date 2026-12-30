package com.languagelearn.account;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Ends a login when the account is deleted or has a new password. The sessions are removed then
 * too, but one can be missed: a login or another request that runs at the same time can write it
 * afterwards.
 */
class LoginCheck extends OncePerRequestFilter {
  private final StoredAccounts accounts;

  LoginCheck(StoredAccounts accounts) {
    this.accounts = accounts;
  }

  @Override
  protected void doFilterInternal(
      HttpServletRequest request, HttpServletResponse response, FilterChain chain)
      throws ServletException, IOException {
    var login = SecurityContextHolder.getContext().getAuthentication();
    if (login != null
        && !(login.getPrincipal() instanceof AccountUser user && accounts.isCurrent(user))) {
      var session = request.getSession(false);
      if (session != null) session.invalidate();
      SecurityContextHolder.clearContext();
    }
    chain.doFilter(request, response);
  }
}
