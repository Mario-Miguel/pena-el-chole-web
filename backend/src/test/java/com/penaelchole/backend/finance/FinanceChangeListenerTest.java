package com.penaelchole.backend.finance;

import static org.assertj.core.api.Assertions.assertThat;

import java.math.BigDecimal;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.event.ApplicationEvents;
import org.springframework.test.context.event.RecordApplicationEvents;

import com.penaelchole.backend.TestcontainersConfiguration;
import com.penaelchole.backend.fee.Fee;
import com.penaelchole.backend.fee.FeeRepository;
import com.penaelchole.backend.member.Member;
import com.penaelchole.backend.member.MemberRepository;
import com.penaelchole.backend.usefullink.UsefulLink;
import com.penaelchole.backend.usefullink.UsefulLinkRepository;

/** Guardar o borrar algo que sale en el informe publica un FinanceChangedEvent. */
@SpringBootTest
@Import(TestcontainersConfiguration.class)
@RecordApplicationEvents
class FinanceChangeListenerTest {

    @Autowired FeeRepository feeRepository;
    @Autowired MemberRepository memberRepository;
    @Autowired UsefulLinkRepository usefulLinkRepository;
    @Autowired ApplicationEvents events;

    @AfterEach
    void cleanUp() {
        feeRepository.deleteAll();
        usefulLinkRepository.deleteAll();
        memberRepository.deleteAll();
    }

    @Test
    void savingUpdatingAndDeletingPublishesTheEvent() {
        Member ana = memberRepository.saveAndFlush(new Member("Ana", "socios", null));
        assertThat(events.stream(FinanceChangedEvent.class)).hasSize(1);
        events.clear();

        Fee fee = feeRepository.saveAndFlush(
                new Fee(ana.getId(), "Ana", "Cuota marzo", new BigDecimal("10"), true, null, null));
        assertThat(events.stream(FinanceChangedEvent.class)).hasSize(1);

        fee.setAmount(new BigDecimal("12"));
        feeRepository.saveAndFlush(fee);
        assertThat(events.stream(FinanceChangedEvent.class)).hasSize(2);

        feeRepository.delete(fee);
        assertThat(events.stream(FinanceChangedEvent.class)).hasSize(3);
    }

    @Test
    void otherEntitiesDoNotPublishIt() {
        usefulLinkRepository.saveAndFlush(new UsefulLink("Web", "https://example.org", null, null, null));

        assertThat(events.stream(FinanceChangedEvent.class)).isEmpty();
    }
}
