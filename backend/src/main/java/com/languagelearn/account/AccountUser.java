package com.languagelearn.account;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.List;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.User;

/**
 * Who is logged in, as stored in the session. The username is not enough, because somebody else can
 * take it after an account is deleted. See {@link LoginCheck}.
 */
public class AccountUser extends User {
  private static final long serialVersionUID = 1;

  private final long accountId;

  /** Changes with the password. Made from the hash, which is different every time. */
  private final String passwordVersion;

  AccountUser(long accountId, String username, String passwordHash) {
    super(username, passwordHash, List.of(new SimpleGrantedAuthority("ACCOUNT")));
    this.accountId = accountId;
    this.passwordVersion = versionOf(passwordHash);
  }

  public long getAccountId() {
    return accountId;
  }

  boolean hasPassword(String passwordHash) {
    return passwordVersion.equals(versionOf(passwordHash));
  }

  private static String versionOf(String passwordHash) {
    try {
      var digest = MessageDigest.getInstance("SHA-256");
      return HexFormat.of().formatHex(digest.digest(passwordHash.getBytes(StandardCharsets.UTF_8)));
    } catch (NoSuchAlgorithmException e) {
      throw new IllegalStateException(e);
    }
  }
}
