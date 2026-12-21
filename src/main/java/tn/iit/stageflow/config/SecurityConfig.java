package tn.iit.stageflow.config;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.AuthenticationFailureHandler;
import org.springframework.security.web.authentication.AuthenticationSuccessHandler;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;
import org.springframework.security.web.authentication.SimpleUrlAuthenticationFailureHandler;
import org.springframework.security.web.authentication.SimpleUrlAuthenticationSuccessHandler;
import org.springframework.security.web.authentication.logout.LogoutSuccessHandler;
import org.springframework.security.web.authentication.logout.SimpleUrlLogoutSuccessHandler;
import org.springframework.security.web.servlet.util.matcher.PathPatternRequestMatcher;
import tn.iit.stageflow.repository.AccountRepository;

import java.io.IOException;

/**
 * Session-based security shared by the server-rendered pages (Thymeleaf) and the CSR application (/app).
 * Requests sent with "Accept: application/json" (the CSR client) get JSON/HTTP status answers on login and
 * logout instead of HTML redirects.
 */
@Configuration
public class SecurityConfig {

    @Bean
    PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    UserDetailsService userDetailsService(AccountRepository accounts) {
        return email -> accounts.findByEmailIgnoreCase(email)
                .map(a -> User.withUsername(a.getEmail()).password(a.getPasswordHash())
                        .roles(a.getRole().name()).disabled(!a.getActif()).build())
                .orElseThrow(() -> new UsernameNotFoundException("Compte inconnu"));
    }

    @Bean
    SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http.authorizeHttpRequests(a -> a
                        .requestMatchers("/login", "/assets/**", "/app", "/app/**", "/favicon.svg",
                                "/api/csrf", "/actuator/health", "/error").permitAll()
                        .anyRequest().authenticated())
                .formLogin(f -> f.loginPage("/login")
                        .successHandler(loginSuccess())
                        .failureHandler(loginFailure())
                        .permitAll())
                .logout(l -> l.logoutSuccessHandler(logoutSuccess()))
                .exceptionHandling(e -> e.defaultAuthenticationEntryPointFor(
                        new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED),
                        PathPatternRequestMatcher.withDefaults().matcher("/api/**")));
        return http.build();
    }

    private static boolean wantsJson(HttpServletRequest request) {
        String accept = request.getHeader("Accept");
        return accept != null && accept.contains(MediaType.APPLICATION_JSON_VALUE);
    }

    private static void json(HttpServletResponse response, int status, String body) throws IOException {
        response.setStatus(status);
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.setCharacterEncoding("UTF-8");
        response.getWriter().write(body);
    }

    private AuthenticationSuccessHandler loginSuccess() {
        var html = new SimpleUrlAuthenticationSuccessHandler("/");
        html.setAlwaysUseDefaultTargetUrl(true);
        return (request, response, authentication) -> {
            if (wantsJson(request)) json(response, HttpServletResponse.SC_OK, "{\"authenticated\":true}");
            else html.onAuthenticationSuccess(request, response, authentication);
        };
    }

    private AuthenticationFailureHandler loginFailure() {
        var html = new SimpleUrlAuthenticationFailureHandler("/login?error");
        return (request, response, exception) -> {
            if (wantsJson(request)) json(response, HttpServletResponse.SC_UNAUTHORIZED,
                    "{\"detail\":\"Identifiants incorrects ou compte désactivé.\"}");
            else html.onAuthenticationFailure(request, response, exception);
        };
    }

    private LogoutSuccessHandler logoutSuccess() {
        var html = new SimpleUrlLogoutSuccessHandler();
        html.setDefaultTargetUrl("/login?logout");
        return (request, response, authentication) -> {
            if (wantsJson(request)) response.setStatus(HttpServletResponse.SC_NO_CONTENT);
            else html.onLogoutSuccess(request, response, authentication);
        };
    }
}
