package com.eduassist.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.eduassist.config.AiProperties;
import java.net.http.HttpTimeoutException;
import java.nio.charset.StandardCharsets;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.server.ResponseStatusException;

class OpenAiProviderTest {
    @Test
    void disabledProviderNeverCallsTheNetwork() {
        var provider = new OpenAiProvider(new AiProperties(false, "test-model", "test-only"));
        assertThatThrownBy(() -> provider.generate("consigne", "document", 10, AiFormat.CHAT))
                .isInstanceOfSatisfying(ResponseStatusException.class,
                        e -> assertThat(e.getStatusCode()).isEqualTo(HttpStatus.SERVICE_UNAVAILABLE));
    }

    @Test
    void quotaAndProviderErrorsAreSanitized() {
        var quota = OpenAiProvider.translate(failure(429, "insufficient_quota"));
        assertThat(quota.getStatusCode().value()).isEqualTo(429);
        assertThat(quota.getReason()).contains("Quota");
        assertThat(OpenAiProvider.translate(failure(429, "rate_limit")).getReason()).contains("Limite");
        assertThat(OpenAiProvider.translate(failure(401, "denied")).getStatusCode().value()).isEqualTo(503);
        var badGateway = OpenAiProvider.translate(failure(500, "private error"));
        assertThat(badGateway.getStatusCode().value()).isEqualTo(502);
        assertThat(badGateway.getMessage()).doesNotContain("private error");
        assertThat(badGateway.getCause()).isNull();
    }

    @Test
    void networkErrorsAndTimeoutsAreDistinguished() {
        var timeout = new ResourceAccessException("unavailable", new HttpTimeoutException("read"));
        assertThat(OpenAiProvider.translate(timeout).getStatusCode().value()).isEqualTo(504);
        assertThat(OpenAiProvider.translate(new ResourceAccessException("offline")).getStatusCode().value())
                .isEqualTo(503);
    }

    private RestClientResponseException failure(int status, String body) {
        return new RestClientResponseException("upstream", status, "", null,
                body.getBytes(StandardCharsets.UTF_8), StandardCharsets.UTF_8);
    }
}
