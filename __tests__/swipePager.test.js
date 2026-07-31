import React, { useRef } from 'react';
import { act, create } from 'react-test-renderer';
import { Text, ScrollView } from 'react-native';
import SwipePager from '../src/components/SwipePager';

function Harness({ pagerRef }) {
  return (
    <SwipePager ref={pagerRef} initialIndex={1}>
      <Text>Page A</Text>
      <Text>Page B</Text>
      <Text>Page C</Text>
    </SwipePager>
  );
}

test('toutes les pages sont montées simultanément (swipe = simple scroll, pas de montage conditionnel)', async () => {
  const pagerRef = { current: null };
  let tree;
  await act(async () => {
    tree = create(<Harness pagerRef={pagerRef} />);
  });

  const texts = tree.root.findAllByType(Text).map((n) => n.props.children);
  expect(texts).toEqual(expect.arrayContaining(['Page A', 'Page B', 'Page C']));
});

test('goToIndex appelle scrollTo avec le bon décalage horizontal', async () => {
  const pagerRef = { current: null };
  let tree;
  await act(async () => {
    tree = create(<Harness pagerRef={pagerRef} />);
  });

  const scrollView = tree.root.findByType(ScrollView);
  scrollView.instance.scrollTo = jest.fn();

  await act(async () => {
    pagerRef.current.goToIndex(2, false);
  });

  expect(scrollView.instance.scrollTo).toHaveBeenCalledWith({ x: expect.any(Number), y: 0, animated: false });
  const call = scrollView.instance.scrollTo.mock.calls[0][0];
  expect(call.x).toBeGreaterThan(0);
});
