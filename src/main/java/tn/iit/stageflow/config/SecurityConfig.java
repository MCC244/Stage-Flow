package tn.iit.stageflow.config;
import tn.iit.stageflow.repository.AccountRepository;
import org.springframework.context.annotation.*;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.core.userdetails.*;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.util.matcher.AntPathRequestMatcher;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;
import org.springframework.http.HttpStatus;
@Configuration
public class SecurityConfig {
    @Bean PasswordEncoder passwordEncoder() { return new BCryptPasswordEncoder(); }
    @Bean UserDetailsService userDetailsService(AccountRepository accounts) {
        return email -> accounts.findByEmailIgnoreCase(email).map(a->User.withUsername(a.getEmail()).password(a.getPasswordHash())
            .roles(a.getRole().name()).disabled(!a.getActif()).build()).orElseThrow(()->new UsernameNotFoundException("Compte inconnu"));
    }
    @Bean SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http.authorizeHttpRequests(a->a.requestMatchers("/login","/assets/**","/actuator/health","/error").permitAll().anyRequest().authenticated())
            .formLogin(f->f.loginPage("/login").defaultSuccessUrl("/",true).permitAll())
            .logout(l->l.logoutSuccessUrl("/login?logout"))
            .exceptionHandling(e->e.defaultAuthenticationEntryPointFor(new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED),new AntPathRequestMatcher("/api/**")));
        return http.build();
    }
}
