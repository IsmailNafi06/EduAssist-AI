package com.eduassist.service;

import com.eduassist.config.AiProperties;
import java.net.http.HttpClient;
import java.net.http.HttpTimeoutException;
import java.net.SocketTimeoutException;
import java.time.Duration;
import java.util.List;
import org.springframework.ai.chat.messages.SystemMessage;
import org.springframework.ai.chat.messages.UserMessage;
import org.springframework.ai.chat.prompt.Prompt;
import org.springframework.ai.openai.OpenAiChatModel;
import org.springframework.ai.openai.OpenAiChatOptions;
import org.springframework.ai.openai.api.OpenAiApi;
import org.springframework.http.HttpStatus;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.retry.support.RetryTemplate;
import org.springframework.stereotype.Component;
import org.springframework.web.client.DefaultResponseErrorHandler;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.server.ResponseStatusException;

@Component
public class OpenAiProvider {
    private final OpenAiChatModel model;

    public OpenAiProvider(AiProperties settings) {
        if (!settings.available()) {
            model = null;
            return;
        }
        var http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(8)).build();
        var factory = new JdkClientHttpRequestFactory(http);
        factory.setReadTimeout(Duration.ofSeconds(60));
        var api = OpenAiApi.builder().apiKey(settings.apiKey())
                .restClientBuilder(RestClient.builder().requestFactory(factory))
                .responseErrorHandler(new DefaultResponseErrorHandler()).build();
        var defaults = OpenAiChatOptions.builder().model(settings.model()).store(false).build();
        model = OpenAiChatModel.builder().openAiApi(api).defaultOptions(defaults)
                .retryTemplate(RetryTemplate.builder().maxAttempts(1).build()).build();
    }

    public String generate(String instructions, String data, int maxTokens, AiFormat format) {
        if (model == null) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "IA indisponible. Vérifiez AI_ENABLED et OPENAI_API_KEY sur le serveur.");
        }
        var options = OpenAiChatOptions.builder().maxTokens(maxTokens)
                .responseFormat(format.responseFormat()).build();
        var prompt = new Prompt(List.of(new SystemMessage(instructions), new UserMessage(data)), options);
        try {
            var result = model.call(prompt).getResult();
            return result == null || result.getOutput() == null ? "" : result.getOutput().getText();
        } catch (RuntimeException ex) {
            // Ne jamais propager ou journaliser le corps ou les en-têtes de l'erreur du fournisseur.
            throw translate(ex);
        }
    }

    static ResponseStatusException translate(Throwable error) {
        for (Throwable t = error; t != null; t = t.getCause()) {
            if (t instanceof RestClientResponseException response) {
                return switch (response.getStatusCode().value()) {
                    case 429 -> new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS,
                            response.getResponseBodyAsString().contains("insufficient_quota")
                                    ? "Quota OpenAI épuisé. Vérifiez la facturation du projet."
                                    : "Limite de requêtes OpenAI atteinte. Réessayez plus tard.");
                    case 401, 403 -> new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                            "Accès du serveur à OpenAI refusé. Vérifiez la configuration.");
                    case 408, 504 -> timeout();
                    default -> new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Erreur du fournisseur IA.");
                };
            }
            if (t instanceof HttpTimeoutException || t instanceof SocketTimeoutException) {
                return timeout();
            }
        }
        return error instanceof ResourceAccessException
                ? new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Connexion au fournisseur IA impossible.")
                : new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Réponse du fournisseur IA indisponible.");
    }

    private static ResponseStatusException timeout() {
        return new ResponseStatusException(HttpStatus.GATEWAY_TIMEOUT, "Délai de réponse de l’IA dépassé.");
    }
}
