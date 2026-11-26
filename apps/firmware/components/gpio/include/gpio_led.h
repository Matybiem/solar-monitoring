#ifndef GPIO_LED_H
#define GPIO_LED_H

#include <stdbool.h>
#include <stdint.h>

#define LED_GPIO_NUM 8
#define LED_BLINK_ON_TIME_MS 100
#define LED_BLINK_OFF_TIME_MS 100
#define LED_BOOT_BLINK_COUNT 3
#define LED_CONNECTED_BLINK_PERIOD_MS 1000

void led_init(void);
void led_on(void);
void led_off(void);
void led_toggle(void);
void led_blink(uint32_t on_ms, uint32_t off_ms);
void led_boot_blink(void);
void led_connected(void);
void led_data_sent(void);

#endif // GPIO_LED_H
